---
name: blender-to-web
description: Pipeline Blender → glTF/GLB du projet montre — inspection CLI du .blend (slots, variantes, rôles matière, triangles, drivers, UV, fichiers manquants), export officiel par 04_PRODUIT_3D/scripts/prepare_web_export.py (matériaux role@M_*, extras slot/variant/default_visible, structure.json, materials.json), optimisation par npm run model:build, conversion des drivers en code, bake des finitions procédurales. À utiliser dès qu'on parle d'exporter ou régénérer le modèle, de Blender en ligne de commande, de glTF/GLB, de propriété « roles », de Slot_/variantes, de drivers, d'UV, de bake ou du fichier montre.blend.
---

# Blender → web (montre)

Le projet a **un exporteur officiel** : `04_PRODUIT_3D/scripts/prepare_web_export.py` (propriété blender-technical-artist). Ce skill explique comment l'utiliser, le contrôler et l'étendre ; il ne propose pas d'exporteur concurrent. Conventions de nommage : `04_PRODUIT_3D/NOMENCLATURE.md` (fait foi).

## Variables
```bash
BLENDER="/Users/romain/Library/Application Support/Steam/steamapps/common/Blender/Blender.app/Contents/MacOS/Blender"
SRC="04_PRODUIT_3D/source/montre_ORIGINAL_ne_pas_modifier.blend"   # lecture seule, jamais sauvegardé
```
Toujours depuis la racine du dépôt, avec `-b --factory-startup` (évite les add-ons utilisateur, ex. BlenderKit). Ne jamais ajouter `-y` : le .blend contient des scripts texte (`montre_configurateur.py`, `montre_materiaux.py`…) qui ne doivent pas s'exécuter sans relecture.

## Faits vérifiés (2026-12-13)
- Unités METRIC, `scale_length` 1.0, affichage mm → **1 unité = 1 m**, modèle à l'échelle réelle (`Montre` ≈ 0,046 × 0,069 × 0,052 m). Scène à 24 fps, Cycles, vue AgX.
- Seule la racine `Montre` est exportée ; `Montre_Classique` est archivée (non exportée).
- Slots à variantes exclusives (empties enfants) : Cadran, Lunette, Bracelet, Aiguilles, Options_Boitier. `Slot_Boitier` = pièces fixes ; `Slot_Rehaut` = pièces fixes + empty `Emplacement_Logo`. `Option_Sans_Poussoirs` est un empty **sans enfant** (feuille).
- Variantes par défaut (empties avec `hide_render` faux) : Aiguilles_Squelette, Bracelet_Metal_Chevrons, Cadran_Squelette, Lunette_Facettee, Option_Sans_Poussoirs.
- 194 292 triangles évalués sous `Montre` (toutes variantes) ; 35 slots matière sans rôle (rubis, fentes, aciers du tourbillon, slots vides) selon le script d'inspection.
- HDRI manquante `interior.exr` : HDRI CC0 fournie avec Blender (`bpy.utils.system_resource("DATAFILES", path="studiolights/world")`, cf. `license.txt`). Le studio (softbox, strips, cartes `Reflet_*`) est dans la scène.
- Sorties actuelles : `04_PRODUIT_3D/web/montre_raw.glb` 7 718 556 octets → `public/models/montre.glb` 1 961 040 octets ; 99 nœuds, 14 variantes, 36 matériaux, 23 rôles conservés (vérifié avec `check-glb-structure.mjs`).

## Procédure
1. **Empreinte de la source** (avant et après, à consigner) : `shasum -a 256 "$SRC"`.
2. **Contrôle préalable** (script de ce skill, lecture seule, ne produit pas de GLB) :
   `"$BLENDER" -b --factory-startup "$SRC" --python-exit-code 1 --python .claude/skills/blender-to-web/blender_web_pipeline.py -- --out 04_PRODUIT_3D/rapports/inspection.json`
   Lire `racines.Montre.slots` (variantes, `par_defaut`, `pieces_fixes`), `objets[].roles/uv/modificateurs/triangles`, `drivers`, `missing_files`, `problemes`. Audit brut complémentaire : `04_PRODUIT_3D/scripts/audit_blend.py`.
3. **Export officiel** :
```bash
"$BLENDER" -b --factory-startup "$SRC" --python 04_PRODUIT_3D/scripts/prepare_web_export.py -- --out 04_PRODUIT_3D/web
```
   Produit `montre_web_travail.blend` (copie annotée), `montre_raw.glb`, `structure.json`, `materials.json`, `export_report.json`. Le script refuse d'écrire sur la source.
4. **Optimisation + copie des données** (depuis `05_DIGITAL/site-web/`) : `npm run model:build` — `gltf-transform optimize` meshopt avec `--flatten false --join false --instance false --palette false --simplify false --prune false`, puis copie de `structure.json`/`materials.json` dans `src/data/generated/`.
5. **Vérification de structure** (sans dépendance) :
   `node ../../.claude/skills/3d-web-optimization/check-glb-structure.mjs ../../04_PRODUIT_3D/web/montre_raw.glb public/models/montre.glb` → doit afficher « OK : structure conservée ».
6. **Empreinte finale** identique à l'étape 1, sinon arrêt et alerte.

## Conventions consommées par le web
- Empties de variante : extras `slot`, `variant` → `userData.slot/variant` (le web indexe sur ces extras, pas sur les noms).
- Tout objet : `userData.default_visible` (issu de `hide_render`).
- Matériaux : copie par slot nommée `role@M_Matiere` (polis : `poli>compagnon@M_Matiere`), extras `role`, `base_material`, `follow` → `material.userData`. GLTFLoader crée un `Mesh` par primitive (un matériau chacun) : le rôle se lit sur chaque primitive, indépendamment de l'ordre des slots.
- Paramètres PBR des `M_*` : `materials.json` (couleur linéaire, metallic, roughness, coat, anisotropy, transmission, ior, sheen, famille de rendu).
- Axes : Y-up ; rotation Z local Blender = rotation **Y local** glTF (appliqué aux aiguilles dans `WatchModel.tsx`).
- Noms sans espace, `.`, `:`, `/` (three.js les assainit et casserait les recherches par nom).

## Drivers → code (relevés par l'inspection, 24 fps, tous sur `rotation_euler[2]`)
| Objet | Expression (par frame) | Lecture |
|---|---|---|
| Squelette_Tourbillon | `-frame*0.0043633` | −0,0043633 × 24 rad/s ≈ 1 tour / 60 s (implémenté) |
| Squelette_Tourbillon_Balancier | `4.0*sin(frame*0.7854)` | oscillation, pulsation 0,7854 × 24 rad/s |
| Squelette_Tourbillon_Echappement | `-floor(frame/4)*0.20944` | pas de 0,20944 rad toutes les 4/24 s |
| Squelette_Tourbillon_Ancre | `0.18*cos(floor(frame/4)*pi)` | bascule ±0,18 rad toutes les 4/24 s |
| Squelette_Roue_Renvoi / _Moyenne / _Minuterie | `frame*0.0009` / `-frame*0.0002` / `-frame*0.0012` | coefficient × 24 rad/s |
En code : `frame = elapsedSeconds * 24`, même formule, appliquée en quaternion autour de Y local composé avec la rotation de repos (voir `threejs-product-viewer`).

## Étendre l'export (dans `prepare_web_export.py`, brief requis)
- Nouveau rôle (ex. `rubis`) : l'ajouter dans la propriété `roles` de la copie de travail, puis dans `RoleId` (`catalog.ts`) — contrat à valider avec le fullstack.
- Bake (perlage, côtes de Genève, gravure) quand une finition n'est pas recréable en paramétrique :
```python
import bpy
obj = bpy.data.objects["Mouvement_Pont_Arriere"]
bpy.context.view_layer.objects.active = obj; obj.select_set(True)
img = bpy.data.images.new("pont_normal", 1024, 1024)
# dans chaque matériau de l'objet : nœud ShaderNodeTexImage(image=img) sélectionné et actif
bpy.context.scene.render.engine = "CYCLES"
bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")
img.filepath_raw = OUT_PNG   # chemin ABSOLU passé après "--", jamais dans source/
img.file_format = "PNG"; img.save()
```

## Pièges
- Sauvegarder la source (ou `chmod` dessus) : interdit. Le travail se fait dans `04_PRODUIT_3D/web/montre_web_travail.blend` (régénérable).
- Lancer `gltf-transform optimize` sans les drapeaux du script npm : joint, aplatit, crée des palettes et supprime la feuille `Option_Sans_Poussoirs`.
- Mesh partagé entre objets aux rôles différents : un seul rôle gagne ; vérifier dans l'inspection.
- `export_apply` applique tous les modificateurs actifs : lire `modificateurs` dans le rapport.
- Les finitions procédurales n'emportent que des facteurs approximatifs (un `metallicFactor` absent vaut 1 en glTF) : le web reconstruit depuis `materials.json`.

## Checklist
- [ ] SHA-256 de la source identique avant/après
- [ ] Inspection relue ; rôles manquants traités ou acceptés par écrit
- [ ] Une variante par défaut au plus par slot exclusif
- [ ] `check-glb-structure.mjs` : « OK : structure conservée »
- [ ] `structure.json` / `materials.json` copiés dans `src/data/generated/`
- [ ] Chiffres de taille et de triangles issus des sorties de commandes, jamais estimés

## Références
- https://docs.blender.org/api/current/ — https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html
- https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html
- https://github.com/KhronosGroup/glTF — https://gltf-transform.dev/cli — https://threejs.org/docs/#examples/en/loaders/GLTFLoader
