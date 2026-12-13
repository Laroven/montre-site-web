---
name: watch-rendering
description: Rendu photoréaliste de montre de luxe, en Cycles ET en WebGL/three.js — matériaux horlogers (acier poli, brossé, microbillé, titane, PVD, céramique, saphir, laque, soleillé, caoutchouc, cuir, textile, lume, rubis), éclairage studio (softbox, strips, cartes de reflet, HDRI CC0), gestion couleur AgX, correspondance MeshPhysicalMaterial. À utiliser pour régler un matériau, un éclairage, un rendu de référence, un reflet raté, un métal trop sombre ou pour aligner le rendu web sur le rendu Blender.
---

# Rendu horloger : Cycles et WebGL

Principe : une montre se photographie par ses **reflets**. Le métal poli n'a presque pas de couleur propre ; il montre ce qui l'entoure. Sans sources larges et contrastées (softboxes, strips, cartes), l'acier paraît gris ou noir, quel que soit le shader.

## 1. Rendu de référence Cycles
Le .blend contient déjà un studio (constaté le 2026-12-13) : lumières AREA `Softbox_Cle`, `Lumiere_Principale`, `Strip_Gauche`, `Strip_Droite`, `Contre_Jour`, `Lumiere_Contre`, `Lumiere_Debouchage`, `Debouchage_Face`, `Lumiere_Zenith` ; cartes émissives `Reflet_Gauche/Droite/Arriere/Plafond` (`M_Reflet_Softbox`, invisibles caméra) ; `Studio_Cyclo`, `Studio_Fond` ; caméra `Camera_Produit` ; world `World_Studio` ; vue AgX « Medium High Contrast ». **Réutiliser ce studio** avant d'en créer un autre.

1. HDRI manquante `interior.exr` : relinker sur la copie fournie avec Blender (CC0, voir `license.txt` du dossier `studiolights/world`), dans un script exécuté sur une copie ou en mémoire :
```python
import bpy, os
WORLD_DIR = bpy.utils.system_resource("DATAFILES", path="studiolights/world")  # vérifié en 5.3.1
HDRI = os.path.join(WORLD_DIR, "interior.exr")   # même image que l'originale ; essayer aussi studio.exr
img = bpy.data.images.get("interior.exr")
if img: img.filepath = HDRI; img.reload()
```
   Pour une HDRI studio plus riche : Poly Haven (CC0, https://polyhaven.com/hdris) — téléchargement uniquement après accord (nom, taille, source annoncés).
   (Script à enregistrer dans `04_PRODUIT_3D/scripts/relink_hdri.py`.)
2. Aperçu rapide existant : `"$BLENDER" -b --factory-startup "$SRC" --python 04_PRODUIT_3D/scripts/render_preview.py -- "$PWD/04_PRODUIT_3D/rendus/apercu.png"` (Cycles, GPU Metal si disponible ; réglages dans le script).
   Rendu sans sauvegarde, sortie absolue :
```bash
"$BLENDER" -b --factory-startup "$SRC" -E CYCLES --python 04_PRODUIT_3D/scripts/relink_hdri.py \
  -o "$PWD/04_PRODUIT_3D/rendus/hero_####" -F PNG -f 1
```
   L'ordre compte : `-o`, `-F` avant `-f`. Échantillons/débruitage via `--python-expr "import bpy; s=bpy.context.scene; s.cycles.samples=256; s.cycles.use_denoising=True"` placé avant `-f`. Consigner moteur, échantillons, résolution et temps réellement mesuré.
3. Ajouter une carte de reflet (si besoin d'un filet de lumière sur la carrure) :
```python
import bpy
bpy.ops.mesh.primitive_plane_add(size=0.08, location=(0.06, -0.02, 0.03))
card = bpy.context.active_object; card.name = "Reflet_Filet"
mat = bpy.data.materials.new("M_Reflet_Filet")
# en 5.3.1, un matériau neuf a déjà un node_tree (vérifié)
emit = mat.node_tree.nodes.new("ShaderNodeEmission"); emit.inputs["Strength"].default_value = 4.0
mat.node_tree.links.new(emit.outputs[0], mat.node_tree.nodes["Material Output"].inputs["Surface"])
card.data.materials.append(mat); card.visible_camera = False
```
   Les échelles sont en mètres (montre ≈ 0,046 m de large).

## 2. Éclairage studio en WebGL (three.js / drei)
Implémentation en place : `Studio()` dans `05_DIGITAL/site-web/src/components/three/WatchStage.tsx` (`Environment resolution={512} frames={1}`, softbox clé, deux strips, contre-jour, anneau de débouchage) — c'est là qu'on règle. Les paramètres PBR des `M_*` viennent de `src/data/generated/materials.json` et sont traduits par famille dans `src/lib/three/watchMaterials.ts` ; la table du §3 sert à calibrer ces familles, pas à créer un second système. Exemple générique pour une nouvelle mise en scène :
Reproduire le studio par des **Lightformers** dans un `Environment` rendu une fois (`frames={1}`) ; pas de lumières dynamiques coûteuses.
```tsx
import { Environment, Lightformer } from "@react-three/drei";
export function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1} background={false}>
      {/* softbox clé au-dessus, face vers le bas */}
      <Lightformer form="rect" intensity={3} position={[0, 4, 1]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
      {/* strips latéraux : filets verticaux sur la carrure */}
      <Lightformer form="rect" intensity={2} position={[-4, 0.5, 1]} rotation-y={Math.PI / 2} scale={[0.4, 6, 1]} />
      <Lightformer form="rect" intensity={1.5} position={[4, 0.5, 1]} rotation-y={-Math.PI / 2} scale={[0.4, 6, 1]} />
      {/* contre-jour doux */}
      <Lightformer form="ring" intensity={0.6} position={[0, 1, -5]} scale={3} />
    </Environment>
  );
}
```
- Positions relatives à la sphère d'environnement (indépendantes de l'échelle du modèle) ; orientations à ajuster visuellement face au produit.
- Fond #090909 : le métal ne reflète pas le fond CSS mais l'environnement ; garder `background={false}`.
- Tone mapping cohérent avec Cycles (AgX) : `onCreated={({ gl }) => { gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1; }}`. Comparer aussi `THREE.NeutralToneMapping` (couleurs de matières plus fidèles) sur captures.
- Ombre : `ContactShadows` de drei avec `frames={1}` (statique), échelle ≈ 0,1 m.

## 3. Table des matériaux (point de départ à calibrer sur rendu de référence)
| Famille | Cycles (Principled BSDF) | three.js `MeshPhysicalMaterial` |
|---|---|---|
| Acier poli (316L) | Metallic 1, Roughness 0.05-0.1, Base ≈ #C8CACC | `metalness:1, roughness:0.08, color:'#c8cacc'` |
| Acier brossé | Metallic 1, Roughness ≈ 0.3, Anisotropic 0.6-0.8 (tangente radiale/linéaire) | `roughness:0.3, anisotropy:0.7, anisotropyRotation` — **exige des UV** (ou tangentes) |
| Microbillé / titane | Metallic 1, Roughness 0.45-0.55 ; titane plus sombre/chaud | `metalness:1, roughness:0.5, color:'#9a9893'` |
| PVD / DLC | Metallic 1, base teintée, Roughness 0.2-0.35 | `metalness:1, color:<teinte>, roughness:0.25` |
| Céramique vernie | Metallic 0, Roughness 0.3-0.4, Coat 1, Coat Roughness 0.03-0.08 | `metalness:0, roughness:0.35, clearcoat:1, clearcoatRoughness:0.05` |
| Laque (cadran) | Metallic 0, Roughness 0.2, Coat 1 | `roughness:0.2, clearcoat:1, clearcoatRoughness:0.02` |
| Soleillé (cadran) | Anisotropie radiale + base métallisée | anisotropie + `anisotropyMap` radiale (UV requises) ou bake |
| Saphir | Transmission 1, IOR 1.77, Roughness 0 | `transmission:1, ior:1.77, thickness:0.0015, roughness:0` (coûteux) ; variante légère : `transparent:true, opacity:0.08, roughness:0, depthWrite:false` |
| Caoutchouc | Metallic 0, Roughness 0.8-0.9 | `roughness:0.85, metalness:0` |
| Cuir | Roughness 0.5-0.7, Sheen 0.5-1 | `roughness:0.6, sheen:1, sheenRoughness:0.5, sheenColor` |
| Textile / tissage | Sheen + normal map tissage (bake) | `sheen:1, sheenRoughness:0.8` + `normalMap` bakée (UV) |
| Lume | Emission faible | `emissive:'<teinte>', emissiveIntensity:0` (0 en jour, augmenté en vue nuit) |
| Rubis | Transmission, IOR 1.76, rouge | `color:'#8a0f1e', transmission:0.6, ior:1.76, roughness:0.05` ou opaque `roughness:0.1, clearcoat:1` |
| Vis bleuies | Metallic 1, base bleu profond, Roughness 0.15 | `metalness:1, color:'#1e3a8a', roughness:0.15` |
Valeurs de couleur en sRGB à l'écriture ; three convertit (ColorManagement actif). `thickness` en mètres (modèle à l'échelle réelle).

## 4. Pièges fréquents
- Métal noir : environnement absent ou trop faible → augmenter les Lightformers, jamais la couleur de base.
- Brossage invisible en web : pas d'UV → anisotropie sans effet ; ajouter des UV à l'export ou baker un `roughnessMap`.
- `doubleSided` hérité de l'export : forcer `side: THREE.FrontSide` sur les pièces fermées (coût et artefacts).
- Saphir en transmission sur mobile : passe de rendu supplémentaire → variante légère.
- Bandes (banding) sur fonds sombres et ombres douces : vérifier sur écran réel ; `dithering: true` sur les matériaux concernés.
- Reflets « trop parfaits » : roughness 0 partout = rendu CG ; varier légèrement poli 0.05-0.1.
- Surexposition des polis sous AgX : baisser l'intensité de la source, pas l'exposition globale.

## 5. Validation
- [ ] Rendu Cycles de référence pour chaque plan clé (paramètres consignés)
- [ ] Capture web au même cadrage, comparée côte à côte (skill `visual-quality-review`)
- [ ] Chaque rôle a une finition définie ; aucune valeur laissée par défaut glTF
- [ ] Lisibilité du cadran (aiguilles/index) sur fond sombre vérifiée en hero et en macro
- [ ] Coût vérifié : transmission et anisotropie limitées aux pièces qui le justifient

## Références
- https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial — https://drei.docs.pmnd.rs/staging/environment — https://drei.docs.pmnd.rs/staging/lightformer
- https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html — https://docs.blender.org/manual/en/latest/advanced/command_line/arguments.html
- KHR_materials_* : https://github.com/KhronosGroup/glTF/tree/main/extensions — HDRI CC0 : https://polyhaven.com/license
