# -*- coding: utf-8 -*-
"""Inspection indépendante du .blend de la montre (lecture seule, aucune sauvegarde).

Complète 04_PRODUIT_3D/scripts/prepare_web_export.py (l'exporteur officiel du projet) :
ce script ne produit pas de GLB, il CONTRÔLE la source avant export — rôles matière
manquants ou inconnus, variantes visibles par défaut (même règle que l'exporteur :
`hide_render` des empties de variante), triangles évalués, UV, modificateurs,
drivers et leurs expressions, fichiers manquants, unités.

Usage (depuis la racine du dépôt) :
  BLENDER="/Users/romain/Library/Application Support/Steam/steamapps/common/Blender/Blender.app/Contents/MacOS/Blender"
  "$BLENDER" -b --factory-startup 04_PRODUIT_3D/source/montre_ORIGINAL_ne_pas_modifier.blend \
      --python-exit-code 1 --python .claude/skills/blender-to-web/blender_web_pipeline.py -- \
      --out 04_PRODUIT_3D/rapports/inspection.json [--root Montre]

Une exception (code de sortie 1 grâce à --python-exit-code) est levée si un problème
« BLOQUANT » est détecté ; le rapport JSON est écrit avant.
"""
import argparse
import json
import os
import sys

import bpy

ROLES = {
    "boitier", "cornes", "poli", "lunette", "verre", "accent", "cadran", "rehaut",
    "sous_cadran", "impression", "index", "aiguilles", "lume", "bracelet",
    "bracelet_metal", "couture", "doublure", "ponts", "rouages", "platine",
    "tourbillon", "vis", "gravure",
}
EXPECTED_SLOTS = [
    "Slot_Boitier", "Slot_Options_Boitier", "Slot_Lunette", "Slot_Rehaut",
    "Slot_Cadran", "Slot_Aiguilles", "Slot_Bracelet",
]
GEOM_TYPES = {"MESH", "CURVE", "FONT", "SURFACE", "META"}


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser(prog="blender_web_pipeline")
    p.add_argument("--out", required=True)
    p.add_argument("--root", action="append")
    args = p.parse_args(argv)
    args.root = args.root or ["Montre"]
    return args


def parse_roles(value):
    """'0:boitier,1:poli' -> {0: 'boitier', 1: 'poli'}"""
    roles = {}
    for part in str(value or "").split(","):
        idx, sep, role = part.strip().partition(":")
        if sep and idx.strip().isdigit():
            roles[int(idx)] = role.strip()
    return roles


def tree(root):
    out, stack = [], [root]
    while stack:
        obj = stack.pop()
        out.append(obj)
        stack.extend(obj.children)
    return out


def triangles(obj, depsgraph):
    """Triangles après modificateurs (Bevel compris)."""
    ev = obj.evaluated_get(depsgraph)
    try:
        mesh = ev.to_mesh()
    except RuntimeError:
        return 0
    try:
        if mesh is None:
            return 0
        mesh.calc_loop_triangles()
        return len(mesh.loop_triangles)
    finally:
        ev.to_mesh_clear()


def inspect(roots):
    scene = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    rep = {
        "fichier": bpy.data.filepath,
        "blender": bpy.app.version_string,
        "fps": scene.render.fps / scene.render.fps_base,
        "unites": {
            "systeme": scene.unit_settings.system,
            "scale_length": scene.unit_settings.scale_length,
            "longueur": scene.unit_settings.length_unit,
        },
        "racines": {}, "drivers": [], "missing_files": [], "problemes": [],
    }
    for name in roots:
        root = bpy.data.objects.get(name)
        if root is None:
            rep["problemes"].append("BLOQUANT racine introuvable : " + name)
            continue
        r = {"slots": {}, "objets": [], "triangles": 0}
        slots = {c.name: c for c in root.children}
        for expected in EXPECTED_SLOTS:
            if name == "Montre" and expected not in slots:
                rep["problemes"].append(f"{name} : slot attendu absent {expected}")
        for slot_name, slot in sorted(slots.items()):
            empties = [c for c in slot.children if c.type == "EMPTY"]  # règle de l'exporteur
            default = sorted(c.name for c in empties if not c.hide_render)
            r["slots"][slot_name] = {
                "variantes": sorted(c.name for c in empties),
                "par_defaut": default,
                "pieces_fixes": sorted(c.name for c in slot.children if c.type != "EMPTY"),
            }
            if len(default) > 1:
                rep["problemes"].append(f"{slot_name} : plusieurs variantes par défaut {default}")
        for obj in tree(root):
            if obj.animation_data:
                for fc in obj.animation_data.drivers:
                    rep["drivers"].append({
                        "objet": obj.name, "chemin": fc.data_path,
                        "index": fc.array_index, "expression": fc.driver.expression,
                    })
            if obj.type not in GEOM_TYPES:
                continue
            tris = triangles(obj, dg)
            r["triangles"] += tris
            roles = parse_roles(obj.get("roles"))
            mats = [s.material.name if s.material else None for s in obj.material_slots]
            for i, mat in enumerate(mats):
                role = roles.get(i)
                if role is None:
                    rep["problemes"].append(f"{obj.name} : slot {i} ({mat}) sans rôle")
                elif role not in ROLES:
                    rep["problemes"].append(f"{obj.name} : rôle inconnu '{role}'")
            r["objets"].append({
                "nom": obj.name, "type": obj.type,
                "parent": obj.parent.name if obj.parent else None,
                "triangles": tris, "materiaux": mats,
                "roles": {str(k): v for k, v in roles.items()},
                "uv": [uv.name for uv in obj.data.uv_layers] if obj.type == "MESH" else [],
                "modificateurs": [m.type for m in obj.modifiers],
                "rendu_visible": not obj.hide_render,
            })
        rep["racines"][name] = r
    for img in bpy.data.images:
        if img.source in {"FILE", "SEQUENCE", "TILED"} and not img.packed_file:
            if not os.path.exists(bpy.path.abspath(img.filepath)):
                rep["missing_files"].append({"image": img.name, "chemin": img.filepath})
    for lib in bpy.data.libraries:
        if not os.path.exists(bpy.path.abspath(lib.filepath)):
            rep["missing_files"].append({"bibliotheque": lib.name, "chemin": lib.filepath})
    return rep


def write_json(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print("[blender_web_pipeline] rapport :", os.path.abspath(path))


def main():
    args = parse_args()
    rep = inspect(args.root)
    write_json(args.out, rep)
    blocking = [p for p in rep["problemes"] if p.startswith("BLOQUANT")]
    print(f"[blender_web_pipeline] {len(rep['problemes'])} problème(s), {len(blocking)} bloquant(s)")
    if blocking:
        raise RuntimeError("; ".join(blocking))


main()
