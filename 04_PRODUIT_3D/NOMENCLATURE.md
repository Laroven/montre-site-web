# Nomenclature 3D — objets, matériaux, export Web

La nomenclature d'origine du fichier Blender est **conservée** : elle est déjà cohérente (français, préfixes stables). L'export Web y ajoute des conventions sans rien renommer dans l'original.

## Objets

| Préfixe | Type | Rôle | Exemple |
|---|---|---|---|
| `Montre` | Empty racine | Hiérarchie exportée | — |
| `Slot_*` | Empty | Emplacement configurable ou groupe fixe | `Slot_Cadran` |
| `<Famille>_<Variante>` | Empty enfant d'un slot | Variante : une seule visible par slot | `Cadran_Squelette` |
| `<Famille>_<Variante>_<Pièce>` | Mesh | Pièce d'une variante | `Bracelet_Caoutchouc_Boucle` |
| `Aiguille_<Style>_<Heures/Minutes/Secondes>` | Mesh | Animable (Z local Blender, Y local glTF) | `Aiguille_Sport_Minutes` |
| `Squelette_*`, `Mouvement_*`, `Masse_Oscillante` | Mesh | Mouvement ; animables listés dans `web/structure.json > animated` | `Squelette_Tourbillon_Cage` |
| `Emplacement_Logo` | Empty | Position réservée au futur logo | — |
| `*_Classique` | — | Ancienne montre archivée (non exportée) | — |

## Propriétés personnalisées (exportées en `userData` glTF)

| Propriété | Sur | Sens |
|---|---|---|
| `roles` | mesh | `index_slot:role` ; voir les 23 rôles dans `rapports/AUDIT_BLENDER.md` |
| `poli_suit` | mesh | Rôle compagnon des slots polis (règle « polis assortis ») |
| `slot`, `variant` | empty de variante | Ajoutées par l'export |
| `default_visible` | tout objet | Visibilité enregistrée dans le fichier (`hide_render`) |

## Matériaux

- **Bibliothèque** : `M_<Matière>[_<Teinte>]`, par exemple `M_Cadran_Petrole`, `M_Ceramique_Noir_Mat`, `M_Vis_Bleuies`.
- **Export Web** : chaque slot matière d'un mesh avec rôle reçoit une copie nommée `role@M_Matiere`, ou `poli>compagnon@M_Matiere` pour les polis. Extras glTF : `role`, `base_material`, `follow`.
- **Catalogue Web** : `05_DIGITAL/site-web/src/data/catalog.ts` liste les options autorisées par rôle (reprises de `montre_configurateur.py`).
- **Paramètres PBR** : `web/materials.json` (couleur linéaire, métal, rugosité, vernis, anisotropie, famille de rendu).

## Fichiers

| Fichier | Rôle | Versionné |
|---|---|---|
| `source/montre_ORIGINAL_ne_pas_modifier.blend` | Copie en lecture seule de l'original | Non (lourd) : à placer à la main ou via Git LFS |
| `web/montre_web_travail.blend` | Copie de travail Web annotée | Non (régénérable) |
| `web/montre_raw.glb` | Export brut (7,7 Mo) | Non (régénérable) |
| `web/structure.json`, `web/materials.json` | Données pour le site | Oui |
| `05_DIGITAL/site-web/public/models/montre.glb` | GLB optimisé meshopt (1,96 Mo, environ 0,77 Mo transférés en gzip) | Oui |

## Régénérer la chaîne complète

```bash
BLENDER="/Users/romain/Library/Application Support/Steam/steamapps/common/Blender/Blender.app/Contents/MacOS/Blender"
"$BLENDER" -b --factory-startup 04_PRODUIT_3D/source/montre_ORIGINAL_ne_pas_modifier.blend \
  --python 04_PRODUIT_3D/scripts/prepare_web_export.py -- --out 04_PRODUIT_3D/web
cd 05_DIGITAL/site-web && npm run model:build
```
