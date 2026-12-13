"""
prepare_web_export.py — Préparation et export Web de la montre (Blender 5.3+)

Usage (ne modifie JAMAIS le fichier source : il est seulement lu) :
  "$BLENDER" -b 04_PRODUIT_3D/source/montre_ORIGINAL_ne_pas_modifier.blend \
      --python 04_PRODUIT_3D/scripts/prepare_web_export.py -- \
      --out 04_PRODUIT_3D/web

Produit dans --out :
  montre_web_travail.blend   copie de travail Web (structure annotée, toutes variantes visibles)
  montre_raw.glb             export glTF binaire (modificateurs appliqués, extras = userData)
  structure.json             slots, variantes, variante par défaut, rôles matière par mesh
  materials.json             bibliothèque M_* traduite en paramètres PBR + famille de rendu
  export_report.json         statistiques (triangles par variante, objets, matériaux)

Principes :
  - seule la hiérarchie de l'empty racine `Montre` (montre sport actuelle) est exportée ;
    la collection archivée `Montre_Classique`, le studio, les lumières et caméras sont exclus.
  - toutes les variantes sont exportées ; la visibilité par défaut (hide_render du fichier source)
    est enregistrée dans la propriété `default_visible` et dans structure.json.
  - les propriétés personnalisées (`roles`, `poli_suit`, `facettes`) sont conservées en extras glTF.
"""
import bpy, json, os, sys, re

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default

SOURCE = bpy.data.filepath
OUT = os.path.abspath(arg("--out", os.path.join(os.path.dirname(SOURCE), "..", "web")))
ROOT_NAME = arg("--root", "Montre")
os.makedirs(OUT, exist_ok=True)
WORK = os.path.join(OUT, "montre_web_travail.blend")
assert os.path.abspath(WORK) != os.path.abspath(SOURCE), "Refus : la sortie écraserait le fichier source"

root = bpy.data.objects[ROOT_NAME]

def descendants(o):
    out = [o]
    for c in o.children:
        out += descendants(c)
    return out

objs = descendants(root)

# ---------------------------------------------------------------- structure
structure = {"root": ROOT_NAME, "source_file": os.path.basename(SOURCE), "slots": {}, "meshes": {}, "animated": []}
for o in objs:
    if o.parent and o.parent.name.startswith("Slot_") and o.type == "EMPTY":
        slot = o.parent.name
        structure["slots"].setdefault(slot, {"variants": [], "default": None})
        structure["slots"][slot]["variants"].append(o.name)
        if not o.hide_render:
            structure["slots"][slot]["default"] = o.name
        o["slot"] = slot
        o["variant"] = o.name
    o["default_visible"] = not o.hide_render

# les slots sans empty de variante (ex. Slot_Boitier, Slot_Rehaut) sont des groupes fixes
for o in objs:
    if o.name.startswith("Slot_") and o.name not in structure["slots"]:
        structure["slots"][o.name] = {"variants": [], "default": None, "fixed": True}

dg = bpy.context.evaluated_depsgraph_get()
tri_total = 0
for o in objs:
    if o.type != "MESH":
        continue
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    ev.to_mesh_clear()
    tri_total += tris
    roles = {}
    if "roles" in o.keys():
        for part in str(o["roles"]).split(","):
            if ":" in part:
                i, r = part.split(":")
                roles[int(i)] = r.strip()
    structure["meshes"][o.name] = {
        "parent": o.parent.name if o.parent else None,
        "materials": [s.material.name if s.material else None for s in o.material_slots],
        "roles": roles,
        "tris": tris,
        "default_visible": not o.hide_render,
    }
    n = o.name
    if re.search(r"Aiguille_.*_(Heures|Minutes|Secondes)$|Chrono_Aiguille|Masse_Oscillante|Balancier|Barillet|Rochet|Roue|Tourbillon|Ancre|Echappement", n):
        structure["animated"].append(n)

# ---------------------------------------------------------------- matériaux
def family(m):
    n = m.name
    types = {x.bl_idname for x in m.node_tree.nodes} if m.node_tree else set()
    if "ShaderNodeBsdfTransparent" in types or n.startswith("M_Verre"):
        return "glass"
    for prefix, fam in [("M_Cadran_Aventurine", "aventurine"), ("M_Cadran_Nacre", "nacre"), ("M_Cadran_Meteorite", "meteorite"),
                        ("M_Cadran_", "sunray"), ("M_Sous_Cadran_", "snailed"), ("M_Ceramique_", "ceramic"), ("M_Caoutchouc_", "rubber"),
                        ("M_Tissu_Carbone", "carbon_weave"), ("M_Tissu_", "fabric"), ("M_Alcantara_", "suede"), ("M_Cuir_", "leather"),
                        ("M_Carbone_Forge", "forged_carbon"), ("M_Bronze", "bronze"), ("M_Ponts_", "cotes_geneve"), ("M_Mouvement", "perlage"),
                        ("M_Lume_", "lume"), ("M_Luminova", "lume"), ("M_Impression_", "print"), ("M_Couture_", "thread"), ("M_Doublure", "rubber"),
                        ("M_Reflet", "studio"), ("M_Studio", "studio")]:
        if n.startswith(prefix):
            return fam
    has_polar = "ShaderNodeTangent" in types
    if m.metallic > 0.5:
        if m.roughness < 0.15:
            return "polished"
        return "brushed" if has_polar else "metal"
    return "flat"

def principled(m):
    if not m.node_tree:
        return None
    for nd in m.node_tree.nodes:
        if nd.bl_idname == "ShaderNodeBsdfPrincipled":
            return nd
    return None

def val(b, k, default=0.0):
    s = b.inputs.get(k) if b else None
    if s is None:
        return default
    v = s.default_value
    try:
        return [round(x, 4) for x in v]
    except TypeError:
        return round(v, 4)

materials = {}
for m in bpy.data.materials:
    if not m.name.startswith("M_"):
        continue
    b = principled(m)
    rgba = list(m.diffuse_color)
    entry = {
        "family": family(m),
        "color": [round(x, 4) for x in rgba[:3]],          # linéaire (espace de rendu Blender)
        "metallic": round(m.metallic, 4),
        "roughness": round(m.roughness, 4),
        "coat": val(b, "Coat Weight"),
        "anisotropy": val(b, "Anisotropic"),
        "transmission": val(b, "Transmission Weight"),
        "ior": val(b, "IOR", 1.5),
        "sheen": val(b, "Sheen Weight"),
        "thin_film": val(b, "Thin Film Thickness"),
        "emission_strength": val(b, "Emission Strength"),
        "emission_color": (val(b, "Emission Color", [0, 0, 0, 1]) or [0, 0, 0, 1])[:3],
        "alpha": round(rgba[3], 4),
        "users": m.users,
        "fake_user": m.use_fake_user,
    }
    materials[m.name] = entry

# ---------------------------------------------------------------- matériaux par rôle
# Chaque emplacement matériau d'un mesh à rôle reçoit une copie nommée "<role>@<M_nom>".
# Le Web lit ainsi le rôle directement sur chaque primitive glTF, sans dépendre de l'ordre des slots.
role_mats = {}
for o in objs:
    if o.type != "MESH":
        continue
    roles = structure["meshes"][o.name]["roles"]
    # règle « polis assortis » de montre_configurateur.py : un slot poli suit le rôle compagnon
    suit = {}
    if "poli_suit" in o.keys():
        for part in str(o["poli_suit"]).split(","):
            if ":" in part:
                i, r2 = part.split(":"); suit[int(i)] = r2.strip()
    for i, slot in enumerate(o.material_slots):
        r = roles.get(i)
        if not r or not slot.material:
            continue
        base_m = slot.material
        follow = (suit.get(i, roles.get(0)) if r == "poli" else None)
        if follow == "poli":
            follow = None
        key = f"{r}>{follow}@{base_m.name}" if follow else f"{r}@{base_m.name}"
        if key not in role_mats:
            cp = base_m.copy(); cp.name = key
            cp["role"] = r                 # extras glTF : empêche la fusion par dédoublonnage
            cp["base_material"] = base_m.name
            if follow:
                cp["follow"] = follow
            role_mats[key] = cp
        slot.material = role_mats[key]

# ---------------------------------------------------------------- UV planaires
# Projection XY dans l'espace de l'empty racine (axe de la montre) pour les meshes sans UV :
# u,v = 0.5 + coordonnée / UV_SPAN. Permet les textures radiales (soleillé, brossage circulaire).
import bmesh
UV_SPAN = 0.05  # 50 mm couvrent l'espace UV [0,1]
root_inv = root.matrix_world.inverted()
for o in objs:
    if o.type != "MESH" or len(o.data.uv_layers) > 0:
        continue
    if o.data.users > 1:
        o.data = o.data.copy()
    m = root_inv @ o.matrix_world
    bm = bmesh.new(); bm.from_mesh(o.data)
    uv = bm.loops.layers.uv.new("UV_Planaire")
    for f in bm.faces:
        for lp in f.loops:
            p = m @ lp.vert.co
            lp[uv].uv = (0.5 + p.x / UV_SPAN, 0.5 + p.y / UV_SPAN)
    bm.to_mesh(o.data); bm.free()

# ---------------------------------------------------------------- préparation export
for o in objs:
    o.hide_render = False
    o.hide_viewport = False
    try:
        o.hide_set(False)
    except RuntimeError:
        pass  # objet hors view layer : sans effet sur l'export par sélection

bpy.ops.object.select_all(action="DESELECT")
selected = 0
for o in objs:
    try:
        o.select_set(True); selected += 1
    except RuntimeError:
        print("Non sélectionnable (hors view layer) :", o.name)
bpy.context.view_layer.objects.active = root

bpy.ops.wm.save_as_mainfile(filepath=WORK, copy=True)   # copie de travail, la session reste sur la source non enregistrée

glb = os.path.join(OUT, "montre_raw.glb")
bpy.ops.export_scene.gltf(
    filepath=glb,
    export_format="GLB",
    use_selection=True,
    use_visible=False,
    export_apply=True,
    export_extras=True,
    export_yup=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_texcoords=True,
    export_normals=True,
)

with open(os.path.join(OUT, "structure.json"), "w") as f:
    json.dump(structure, f, indent=1, ensure_ascii=False)
with open(os.path.join(OUT, "materials.json"), "w") as f:
    json.dump(materials, f, indent=1, ensure_ascii=False)

per_variant = {}
for slot, s in structure["slots"].items():
    for v in s["variants"]:
        vo = bpy.data.objects[v]
        per_variant[v] = sum(structure["meshes"].get(d.name, {}).get("tris", 0) for d in descendants(vo))
report = {
    "blender": bpy.app.version_string,
    "objects_exported": selected,
    "meshes": len(structure["meshes"]),
    "tris_all_variants": tri_total,
    "tris_per_variant": per_variant,
    "materials_in_library": len(materials),
    "glb_bytes": os.path.getsize(glb),
}
with open(os.path.join(OUT, "export_report.json"), "w") as f:
    json.dump(report, f, indent=1, ensure_ascii=False)
print("EXPORT_OK", json.dumps({k: v for k, v in report.items() if k != "tris_per_variant"}))
