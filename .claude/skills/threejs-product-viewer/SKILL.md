---
name: threejs-product-viewer
description: Viewer produit 3D de la montre en React Three Fiber 9 / drei 10 / three 0.187 dans Next.js 16 — architecture en place (WatchStage, WatchModel, watchMaterials), index slots/variantes/primitives par rôle via userData, application de configuration sans rechargement, matériaux MeshPhysicalMaterial partagés en cache depuis materials.json, studio Lightformer, CameraControls et vues, frameloop demand/always, compileAsync, aiguilles et tourbillon animés, diagnostic. À utiliser pour modifier ou déboguer src/components/three/** ou src/lib/three/**, ajouter une animation mécanique, une vue caméra, une famille de matériau, ou corriger un rendu R3F.
---

# Viewer produit R3F

Données d'entrée : skill `blender-to-web` (GLB meshopt, extras `slot`/`variant`/`role`/`base_material`/`follow`, échelle en mètres). Matières et lumière : `watch-rendering`. Budget : `3d-web-optimization`. Chemins relatifs à `05_DIGITAL/site-web/`.

## Architecture en place (lue le 2026-12-13)
| Fichier | Rôle |
|---|---|
| `src/components/three/WatchStage.tsx` | `<Canvas>` (AgX, `dpr [1,2]`, `AdaptiveDpr`), studio `Environment frames={1}` + `Lightformer`, `CameraControls` et table `VIEWS` (trois-quarts, face, profil, dos, macro), `frameloop` « always » seulement si cadran squelette (tourbillon visible) et pas de reduced-motion, `__stage` exposé hors production |
| `src/components/three/WatchModel.tsx` | `useGLTF(MODEL_URL)`, `indexScene`, `applyConfig` en `useLayoutEffect` + `invalidate`, `gl.compileAsync` avant `onReady`, aiguilles à l'heure réelle (1 Hz), tourbillon 1 tour/60 s, recentrage sur `Boitier_Carrure` |
| `src/lib/three/watchMaterials.ts` | `getWatchMaterial(name, brush)` : un `MeshPhysicalMaterial` partagé par nom `M_*` et mode de brossage (`axial`/`linear`), construit depuis `materials.json` par famille ; cartes d'anisotropie radiale/circulaire générées en code ; `disposeWatchMaterials()` |
| `src/data/catalog.ts` | `MATERIALS`, `STRUCTURE` (JSON générés), `derivedVariants` (règle chrono), options par rôle |

## Principes à préserver
1. **Rien ne se recharge** : variante = `visible`, matière = réassignation d'un matériau partagé. Vérifier qu'une seule requête `.glb` part par session.
2. **Le rôle se lit sur la primitive** (`material.userData.role`), jamais sur l'ordre des slots ni sur un nom de mesh.
3. **Rendu à la demande** : toute mutation hors React → `invalidate()`. `frameloop="always"` uniquement pendant un mouvement continu.
4. **Matériaux partagés** : ne jamais `dispose()` un matériau du cache depuis un composant ; seul `disposeWatchMaterials()` le fait (sortie du configurateur).

## Procédures
### Ajouter une option de matière
1. Vérifier que le `M_*` existe dans `src/data/generated/materials.json` (sinon : export Blender, skill `blender-to-web`).
2. L'ajouter aux options du rôle dans `catalog.ts` (propriétaire fullstack) — aucun changement 3D si la famille est déjà gérée.
3. Nouvelle famille de rendu : ajouter un `case` dans `build()` de `watchMaterials.ts` en suivant la table de `watch-rendering` ; contrôler `gl.info.programs.length` avant/après (un programme supplémentaire par combinaison de fonctions activées).

### Ajouter une vue caméra
Ajouter une entrée à `VIEWS` (`pos`, `target` en mètres, repère recentré sur la carrure) et au type `CameraView` du store ; `setLookAt(..., !reducedMotion)` gère déjà la transition sans animation en reduced-motion.

### Animer une pièce du mouvement (drivers Blender)
Formules dans `blender-to-web`. Composer avec la rotation de repos autour de Y local (même convention que les aiguilles) :
```tsx
const AXIS = new THREE.Vector3(0, 1, 0);          // Z local Blender -> Y local glTF
const q = new THREE.Quaternion();
type Spinner = { obj: THREE.Object3D; rest: THREE.Quaternion; angle: (frame: number) => number };
const spinners: Spinner[] = [
  { obj: balancier, rest: balancier.quaternion.clone(), angle: (f) => 4.0 * Math.sin(f * 0.7854) },
  { obj: echappement, rest: echappement.quaternion.clone(), angle: (f) => -Math.floor(f / 4) * 0.20944 },
];
useFrame(({ clock }) => {
  if (!running) return;                              // visible ET pas de reduced-motion
  const frame = clock.elapsedTime * 24;              // la scène Blender est à 24 fps
  for (const s of spinners) s.obj.quaternion.copy(s.rest).multiply(q.setFromAxisAngle(AXIS, s.angle(frame)));
});
```
Indexer les objets une fois dans `indexScene` (par nom exact, ex. `Squelette_Tourbillon_Balancier`) ; vérifier visuellement l'axe et le sens sur une capture macro.

### Piloter la scène depuis le scrollytelling
Lire un rig mutable (`src/lib/motion/story-rig.ts`, skill `cinematic-scrollytelling`) dans `useFrame` ; ne jamais passer la progression par un état React. Vue éclatée : position de repos mémorisée + direction et distance par pièce, `obj.position.copy(rest).addScaledVector(dir, rig.explode * dist)`.

### Capture d'image
`WatchStage` transmet `onCanvas(canvas, render)` ; la capture appelle `render()` puis `canvas.toBlob()` dans le même tick. Le canvas est créé avec `preserveDrawingBuffer: true` : coût possible sur GPU mobile — à mesurer, et à retirer si la capture « render puis lecture » suffit.

## Diagnostic (dev uniquement)
```js
// console du navigateur ou page.evaluate en test (NODE_ENV !== "production")
const { gl, scene } = window.__stage;
({ calls: gl.info.render.calls, triangles: gl.info.render.triangles,
   programs: gl.info.programs.length, geometries: gl.info.memory.geometries });
scene.getObjectByName("Cadran_Chrono").visible;
```
Signal de chargement pour les tests : `[data-ready="true"]` sur le conteneur du canvas du configurateur.

## Pièges
- Muter la `scene` de `useGLTF` : elle est mise en cache et partagée ; deux canvas simultanés → `scene.clone()` et un index par clone.
- `rotation.y = angle` sur un nœud ayant une rotation de repos : pièce désaxée ; toujours composer des quaternions.
- `useFrame` qui anime en `frameloop="demand"` : ne s'exécute qu'aux frames demandées ; basculer en `always` le temps du mouvement.
- Anisotropie sans UV : sans effet ; l'export ajoute une projection planaire centrée — ne pas la supprimer.
- Matériau transparent (saphir) : `depthWrite:false` déjà réglé ; un nouveau verre doit suivre la même règle pour éviter de masquer le cadran.

## Checklist
- [ ] Une seule requête `.glb` pendant une session de configuration (onglet Réseau)
- [ ] `gl.info.programs.length` stable après avoir parcouru toutes les options une fois
- [ ] `invalidate()` après chaque mutation hors React ; aucun écran figé
- [ ] Animations arrêtées en reduced-motion et quand la pièce n'est pas visible
- [ ] Appels de dessin et triangles relevés par vue (`__stage`) et consignés
- [ ] Aucune erreur/avertissement WebGL en console

## Références
- https://r3f.docs.pmnd.rs/api/canvas — https://r3f.docs.pmnd.rs/advanced/scaling-performance
- https://drei.docs.pmnd.rs/loaders/gltf-use-gltf — https://drei.docs.pmnd.rs/controls/camera-controls — https://drei.docs.pmnd.rs/staging/lightformer
- https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial — https://threejs.org/docs/#api/en/renderers/WebGLRenderer
