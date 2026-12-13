import bpy, json, sys, os
out = {}
out["blender"] = bpy.app.version_string
out["scenes"] = []
for sc in bpy.data.scenes:
    out["scenes"].append({"name": sc.name, "engine": sc.render.engine, "unit": sc.unit_settings.system, "scale": sc.unit_settings.scale_length, "length_unit": sc.unit_settings.length_unit, "frames": [sc.frame_start, sc.frame_end], "camera": sc.camera.name if sc.camera else None, "world": sc.world.name if sc.world else None})
def coll_tree(c, d=0):
    return {"name": c.name, "objects": [o.name for o in c.objects], "children": [coll_tree(x, d+1) for x in c.children]}
out["collections"] = coll_tree(bpy.context.scene.collection)
dg = bpy.context.evaluated_depsgraph_get()
objs = []
tot = 0
for o in bpy.data.objects:
    e = {"name": o.name, "type": o.type, "parent": o.parent.name if o.parent else None,
         "loc": [round(v,5) for v in o.location], "rot": [round(v,4) for v in o.rotation_euler], "scale": [round(v,4) for v in o.scale],
         "dims": [round(v,5) for v in o.dimensions], "hide_viewport": o.hide_viewport, "hide_render": o.hide_render,
         "collections": [c.name for c in o.users_collection],
         "modifiers": [{"name": m.name, "type": m.type, "show_render": m.show_render} for m in o.modifiers],
         "materials": [s.material.name if s.material else None for s in o.material_slots],
         "anim": bool(o.animation_data and o.animation_data.action)}
    if o.type == "MESH":
        me = o.data
        e["mesh"] = me.name; e["mesh_users"] = me.users
        e["verts"] = len(me.vertices); e["faces"] = len(me.polygons)
        e["tris_base"] = sum(len(p.vertices)-2 for p in me.polygons)
        e["uv_layers"] = [u.name for u in me.uv_layers]
        try:
            ev = o.evaluated_get(dg); m2 = ev.to_mesh()
            e["tris_eval"] = sum(len(p.vertices)-2 for p in m2.polygons); ev.to_mesh_clear()
            tot += e["tris_eval"]
        except Exception as ex: e["eval_err"] = str(ex)
    if o.type == "CURVE":
        e["curve"] = {"bevel_depth": o.data.bevel_depth, "extrude": o.data.extrude, "splines": len(o.data.splines)}
    if o.type == "FONT":
        e["text"] = o.data.body
    objs.append(e)
out["objects"] = objs
out["total_tris_eval"] = tot
mats = []
for m in bpy.data.materials:
    md = {"name": m.name, "users": m.users, "use_nodes": m.use_nodes, "diffuse": list(m.diffuse_color)}
    if m.use_nodes and m.node_tree:
        nodes = []
        for n in m.node_tree.nodes:
            nd = {"name": n.name, "type": n.bl_idname}
            if n.bl_idname == "ShaderNodeBsdfPrincipled":
                vals = {}
                for k in ["Base Color","Metallic","Roughness","IOR","Alpha","Transmission Weight","Coat Weight","Anisotropic","Specular IOR Level"]:
                    s = n.inputs.get(k)
                    if s is not None:
                        v = s.default_value
                        try: v = [round(x,4) for x in v]
                        except TypeError: v = round(v,4)
                        vals[k] = {"v": v, "linked": s.is_linked}
                nd["inputs"] = vals
            if n.bl_idname == "ShaderNodeTexImage":
                nd["image"] = n.image.name if n.image else None
            nodes.append(nd)
        md["nodes"] = nodes
    mats.append(md)
out["materials"] = mats
out["images"] = [{"name": i.name, "filepath": i.filepath, "packed": bool(i.packed_file), "size": list(i.size), "source": i.source} for i in bpy.data.images]
out["libraries"] = [l.filepath for l in bpy.data.libraries]
out["actions"] = [{"name": a.name, "users": a.users} for a in bpy.data.actions]
out["worlds"] = [w.name for w in bpy.data.worlds]
out["cameras"] = [{"name": c.name, "lens": c.lens} for c in bpy.data.cameras]
out["lights"] = [{"name": l.name, "type": l.type, "energy": l.energy} for l in bpy.data.lights]
missing = []
for i in bpy.data.images:
    if i.source == "FILE" and not i.packed_file:
        p = bpy.path.abspath(i.filepath)
        if not os.path.exists(p): missing.append(p)
out["missing_files"] = missing
json.dump(out, open(sys.argv[-1], "w"), indent=1)
print("AUDIT_OK", tot)
