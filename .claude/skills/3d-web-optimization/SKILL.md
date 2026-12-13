---
name: 3d-web-optimization
description: Optimisation 3D web mesurée pour la montre — inspection et budget du GLB, chaîne npm run model:build (glTF-Transform meshopt), vérification de structure sans dépendance (check-glb-structure.mjs), textures WebP/KTX2 sans casser la hiérarchie Slot_/variantes ni les matériaux par rôle, réduction de géométrie (Bevel, pièces cachées), draw calls, DPR adaptatif, frameloop à la demande, chargement différé, cache HTTP, mesures FPS/LCP/mémoire GPU. À utiliser quand le GLB est trop lourd, que le FPS chute, que le mobile chauffe, avant une mise en ligne, ou pour toute commande gltf-transform.
---

# Optimisation 3D web (mesurer d'abord)

Règle : aucun objectif déclaré atteint sans mesure datée (outil, machine, build). Objectifs du projet à mesurer : 60 FPS desktop, LCP ≤ 2,5 s, CLS ≈ 0, GLB de « quelques Mo ». Skills globaux complémentaires : `performance`, `core-web-vitals`, `gsap-performance`.

## État actuel (vérifié le 2026-12-13 avec `check-glb-structure.mjs`)
`04_PRODUIT_3D/web/montre_raw.glb` 7 718 556 octets → `public/models/montre.glb` 1 961 040 octets (meshopt + quantification) ; 99 nœuds, 14 variantes, 36 matériaux, 23 rôles conservés ; 0 texture ; 194 292 triangles évalués sous `Montre` dans Blender (toutes variantes). Le transfert compressé HTTP n'est pas mesuré ici : le relever dans l'onglet Réseau sur build de production.

## 1. Inspecter
```bash
cd 05_DIGITAL/site-web
npx gltf-transform inspect public/models/montre.glb          # CLI installée en devDependency (4.5.x)
node ../../.claude/skills/3d-web-optimization/check-glb-structure.mjs ../../04_PRODUIT_3D/web/montre_raw.glb public/models/montre.glb
```
Lire : taille par mesh (repérer les 5 plus lourds), primitives, matériaux, extensions. Croiser avec les `triangles` par objet du rapport d'inspection Blender (skill `blender-to-web`).

## 2. Budget (à remplir, pas à inventer)
| Poste | Mesuré | Objectif (validé par l'équipe) | Méthode |
|---|---|---|---|
| GLB transféré (Ko) | | « quelques Mo » → chiffre à fixer | onglet Réseau, build prod |
| Triangles configuration par défaut | | | `__stage.gl.info.render.triangles` |
| Draw calls par vue | | | `__stage.gl.info.render.calls` |
| Programmes shader | | | `__stage.gl.info.programs.length` |
| FPS (médiane, 10 s, headed) | | 60 desktop | script rAF ci-dessous |
| LCP / CLS | | ≤ 2,5 s / ≈ 0 | Lighthouse ou PerformanceObserver |

## 3. Compresser sans casser la structure
Chaîne en place : `npm run model:build` = `gltf-transform optimize … --compress meshopt --flatten false --join false --instance false --palette false --simplify false --prune false`, puis copie de `structure.json`/`materials.json`. Ces drapeaux sont **obligatoires** : par défaut `optimize` joint les meshes, aplatit la hiérarchie, fusionne les matériaux en palettes, instancie, simplifie et supprime les feuilles (`Option_Sans_Poussoirs`) — le configurateur ne retrouverait plus variantes ni rôles.
Après chaque changement : `check-glb-structure.mjs` doit afficher « OK : structure conservée » (code de sortie 1 sinon).

- **meshopt** (décodé par défaut par `useGLTF` de drei) plutôt que Draco : décodage léger.
- **Quantification** (`KHR_mesh_quantization`, incluse) : elle peut modifier les transformations de nœuds. Vérifier visuellement que tourbillon, aiguilles et pièces animées tournent toujours autour de leur axe ; en cas de décentrage, piloter la rotation via un empty parent ajouté à l'export.
- **Textures** (si des bakes arrivent) : `--texture-compress webp` ; KTX2/Basis plus économe en mémoire GPU mais requiert l'outil `toktx`, non installé (installation sur accord).
- Pistes supplémentaires à mesurer avant adoption : `--simplify` ciblé hors pièces polies vues en macro (jamais global), séparation « défaut » / « variantes » en deux GLB.

## 4. Réduire à la source (Blender, copie de travail)
1. Trier les objets par triangles (rapport d'inspection). Cibler d'abord les pièces nombreuses et peu visibles (rouages internes, vis, maillons).
2. Bevel : réduire `segments` sur les petites pièces plutôt que décimer (préserve les reflets des arêtes).
3. Supprimer les faces jamais visibles (dessous de pièces collées) ; ne pas décimer les surfaces polies vues en macro.
4. Comparer captures avant/après au même cadrage (skill `visual-quality-review`).
5. Si le poids reste trop élevé : séparer en GLB « défaut » + GLB « variantes » chargés à la demande (impact sur l'index : à valider avec le webgl).

## 5. Exécution
- `frameloop="demand"` + `invalidate()` ; `"always"` uniquement pendant une animation continue.
- DPR : `dpr={[1, 2]}` desktop ; plafond 1,5 mobile ; dégradation via `PerformanceMonitor` de drei :
```tsx
const [dpr, setDpr] = useState(1.5);
<Canvas dpr={dpr}><PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />…</Canvas>
```
- `Environment frames={1}`, `ContactShadows frames={1}`, pas de shadow maps dynamiques.
- Transmission (saphir) et anisotropie limitées aux pièces visibles qui le justifient ; variante légère sur mobile.
- Matériaux partagés par nom `M_*` et mode de brossage (cache de `watchMaterials.ts`) : moins de programmes et d'états.
- `preserveDrawingBuffer: true` (pour la capture) peut coûter sur GPU mobile : mesurer avec et sans ; la capture « `render()` puis `toBlob()` dans le même tick » s'en passe.
- Chargement : poster d'abord, GLB ensuite (`useGLTF.preload` déclenché après l'affichage du hero) ; nom de fichier versionné (`montre.v3.glb`) + en-tête `Cache-Control: public, max-age=31536000, immutable` via `headers()` de `next.config` (modification du fichier par son propriétaire).

## 6. Mesurer
FPS (navigateur réel, mode headed — le headless peut rendre en logiciel et fausse le résultat) :
```ts
// page.evaluate ou console DevTools
await new Promise<number[]>((resolve) => {
  const t: number[] = []; const end = performance.now() + 10_000;
  const tick = (now: number) => { t.push(now); now < end ? requestAnimationFrame(tick) : resolve(t); };
  requestAnimationFrame(tick);
}).then((t) => { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b);
  return { medianFps: 1000 / d[Math.floor(d.length / 2)], p95FrameMs: d[Math.floor(d.length * 0.95)] }; });
```
Info rendu (hors production) : `window.__stage.gl.info` → `render.calls`, `render.triangles`, `memory.geometries`, `memory.textures`, `programs.length`.
Trace : Chrome DevTools MCP `performance_start_trace` / `performance_stop_trace` sur build de production (`npm run build && npm run start`).

## Pièges
- Mesurer sur `next dev` : non représentatif.
- `--palette` ou une déduplication des matériaux : fusionne des copies `role@M_X` identiques → rôle perdu.
- `prune` par défaut : supprime les empties feuilles (`Option_Sans_Poussoirs`) — d'où `--prune false`.
- `instance` : remplace des nœuds nommés par un nœud instancié → variantes/rôles introuvables.
- Optimiser les textures avant d'avoir validé qu'elles sont nécessaires (bake vs matériau paramétrique).

## Checklist
- [ ] Tableau de budget rempli avec valeurs mesurées et méthode
- [ ] `check-glb-structure.mjs` : « OK : structure conservée »
- [ ] Mécanisme et vue éclatée visuellement corrects après quantification
- [ ] Aucune requête GLB avant l'affichage du poster ; cache HTTP vérifié dans l'onglet Réseau
- [ ] FPS, LCP, CLS mesurés sur build de production, 3 passes, médiane rapportée

## Références
- https://gltf-transform.dev/cli — https://gltf-transform.dev/modules/functions — https://meshoptimizer.org/gltf/
- https://threejs.org/docs/#api/en/renderers/WebGLRenderer.info — https://drei.docs.pmnd.rs/performances/performance-monitor
- https://web.dev/vitals/ — https://developer.chrome.com/docs/devtools/performance
