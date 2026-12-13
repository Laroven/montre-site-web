# Site web — expérience horlogère et configurateur 3D

Prototype Next.js de l'expérience digitale de la montre. **Marque, logo, prix et options sont provisoires.**

## Lancer le projet

Prérequis vérifiés : Node.js 26.5, npm 11.17.

```bash
cd 05_DIGITAL/site-web
npm install
npm run dev            # http://localhost:3000  (configurateur : /configurateur)
```

Production locale :

```bash
npm run build && npm start
```

## Scripts

| Script | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run typecheck` | Vérification TypeScript |
| `npm run lint` | ESLint (config Next.js) |
| `npm run test:e2e` | Tests Playwright desktop + mobile (lance un build) ; première fois : `npx playwright install chromium` |
| `npm run model:build` | Optimise `04_PRODUIT_3D/web/montre_raw.glb` en `public/models/montre.glb` (meshopt) et copie `structure.json` / `materials.json` |

## Mettre à jour le modèle 3D

1. Exporter depuis Blender (voir `04_PRODUIT_3D/NOMENCLATURE.md`) : `prepare_web_export.py` ne lit que la copie de l'original.
2. `npm run model:build`
3. Recharger le site : le catalogue (`src/data/catalog.ts`) filtre automatiquement les matières absentes.

## Organisation du code

```
src/
  app/                      routes (App Router) : / (provisoire), /configurateur
  config/brand.ts           ← nom, logo, mentions : TOUTES les variables de marque
  styles/tokens.css         ← palette, typographie, espacements (variables CSS)
  data/catalog.ts           ← options, rôles, styles de bracelet, préréglages, règles, prix (null)
  data/generated/           structure.json + materials.json issus de Blender (ne pas éditer)
  lib/three/watchMaterials.ts   traduction des matériaux Blender en MeshPhysicalMaterial (cache partagé)
  lib/config-codec.ts       encodage versionné des configurations (partage, futur panier/commande)
  store/configurator.ts     état Zustand + sauvegarde locale
  components/three/         scène R3F : WatchStage (studio, caméra), WatchModel (variantes, matières)
  components/configurator/  interface du configurateur
tests/                      Playwright
```

## Changer la marque ou la palette

- Nom, monogramme, logo : `src/config/brand.ts` (`logoSrc: "/brand/logo.svg"` affiche le logo à la place de l'emplacement réservé).
- Couleurs et typographie : `src/styles/tokens.css` ; familles de polices : `src/app/layout.tsx`.
