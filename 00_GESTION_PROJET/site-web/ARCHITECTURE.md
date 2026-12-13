# Architecture — site web et configurateur 3D

## Chaîne de production du modèle

```
montre.blend (original, lecture seule, SHA-256 vérifié)
   │  Blender 5.3.1 CLI  ·  04_PRODUIT_3D/scripts/prepare_web_export.py
   ▼
montre_web_travail.blend  +  montre_raw.glb (7,7 Mo)  +  structure.json  +  materials.json
   │  gltf-transform 4.5.1 (meshopt, graphe de scène conservé)  ·  npm run model:build
   ▼
public/models/montre.glb (1,96 Mo ; 0,77 Mo transférés en gzip, mesuré)
   │  useGLTF (drei, décodeur meshopt)
   ▼
WatchModel : index des slots / variantes / primitives par rôle → applyConfig()
```

Ce que fait l'export :
- seule la hiérarchie `Montre` est exportée, avec **toutes** les variantes ; la visibilité par défaut est enregistrée ;
- les modificateurs sont appliqués et les propriétés personnalisées passent en `userData` ;
- chaque slot matière devient `role@M_Matiere` (extras `role`, `base_material`, `follow`) : le Web lit le rôle sur chaque primitive, sans dépendre de l'ordre des slots ;
- une projection UV planaire, centrée sur l'axe de la montre, est ajoutée aux pièces sans UV (anisotropie radiale ou circulaire).

## Application

| Couche | Choix | Fichiers |
|---|---|---|
| Framework | Next.js 16.5 (App Router), React 19.3, TypeScript 5.9 | `src/app` |
| 3D | three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7 | `src/components/three`, `src/lib/three` |
| État | Zustand 5.1 + `persist` (localStorage) | `src/store/configurator.ts` |
| Données | Catalogue typé, généré en partie depuis Blender | `src/data` |
| Style | CSS Modules + variables CSS (pas de Tailwind) | `src/styles/tokens.css`, `*.module.css` |
| Animation | GSAP 3.15 + ScrollTrigger + @gsap/react (installés, pas encore utilisés : phases 7-8) | — |
| Tests | Playwright 1.66 (desktop 1440×900, Pixel 7) | `tests/` |

## Principes du temps réel

- **Aucun rechargement** du modèle : un changement d'option ne fait que basculer `visible` ou réassigner un matériau partagé (cache par nom + mode de brossage). Vérifié : une seule requête `.glb` pendant toute une session de test.
- **Rendu à la demande** (`frameloop="demand"`) sauf si le tourbillon est visible et que l'utilisateur n'a pas activé la réduction des animations.
- **Compilation asynchrone des shaders** (`compileAsync`) avant révélation : pas de premier rendu noir.
- **DPR limité** à [1, 2] avec `AdaptiveDpr`.
- **Studio sans HDRI externe** : des `Lightformer` reproduisent le studio Blender (softbox, strips, contre-jour), donc aucune dépendance de licence ni requête réseau.
- **Tone mapping AgX**, le même opérateur que le rendu Cycles du fichier.
- **Repli sans WebGL 2** : rendu Blender fixe (`public/images/montre-rendu-blender.jpg`).

## Évolutions prévues dans l'architecture

- **Panier et commande** : `encodeConfig()` produit un identifiant de configuration versionné et validé contre le catalogue, à stocker tel quel dans une ligne de panier puis de commande (back-office et paiement non branchés, conformément à la demande).
- **Prix** : `PRICE = null` dans le catalogue ; le champ est prévu par option sans être renseigné.
- **Internationalisation** : textes à externaliser lors de la phase 6 (le site est en français).
