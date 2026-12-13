# Avancement et rapport de tests — site web

## 1. Environnement vérifié (13/12/2026)

| Outil | État |
|---|---|
| Claude Code | 2.1.220 |
| Git | 2.50.1 ; **GitHub CLI `gh` absent** ; dépôt de l'équipe **absent de la machine** |
| Node.js / npm | 26.5.0 / 11.17.0 (pnpm, yarn et bun absents) |
| Python | 3.9.6 (système) |
| Blender | 5.3.1 (installé via Steam), CLI opérationnelle |
| Blender MCP | Configuré. Mode live : **Blender non lancé** (port 9876 fermé). Mode CLI : exécutable introuvable (`BLENDER_PATH` absent) |
| Playwright | Plugin MCP actif ; `@playwright/test` 1.66 + Chromium 1259 installés pour le projet |
| Chrome DevTools MCP | Connecté |
| Context7 | Installé, **non autorisé** (`/mcp` puis Authenticate) |
| Agents globaux existants | marketing-concurrence, direction-artistique, ux-ui, motion-design (conservés) |
| Skills globaux existants | 34, dont les 8 skills officiels GSAP et frontend-design (conservés) |

## 2. Phases

| Phase | État |
|---|---|
| 1. Références et contexte | Partielle : Rolex en 403, Pinterest vide, image jointe analysée ; **dépôt GitHub non disponible** |
| 2. Agents, Skills, outils | 8 agents et 10 Skills dans `.claude/` (frontmatter validé ; `check-glb-structure.mjs` : structure du GLB conservée) ; dépendances installées |
| 3. Audit et préparation Blender | Faite : `04_PRODUIT_3D/rapports/AUDIT_BLENDER.md`, scripts réutilisables, GLB |
| 4. Viewer 3D avec la vraie montre | Faite |
| 5. Modification indépendante des matériaux et composants | Faite et testée |
| 6 à 12 | À venir, **après validation de la direction artistique** |

## 3. Tests réalisés

### Fonctionnels (dev, scène inspectée par script, 13 interactions via l'interface)

| Action | Effet vérifié dans la scène 3D |
|---|---|
| Lunette Graduée | `Lunette_Graduee_Bague` visible, facettée masquée |
| Boîtier Or rose | `Boitier_Carrure` reçoit `M_Or_Rose` (rôle boitier) |
| Cadran Chronographe | cadran chrono visible, squelette masqué, **poussoirs affichés automatiquement** |
| Cadran Soleillé vert | `Cadran_Chrono_Fond` reçoit `M_Cadran_Vert` |
| Bracelet Caoutchouc puis orange | variante caoutchouc seule visible ; matière `M_Caoutchouc_Orange` |
| Bracelet Cuir | variante textile ; matière cuir par défaut, compatible avec le style |
| Aiguilles Sport puis Or jaune | variante sport visible, matière appliquée |
| Préréglage Glacier | toutes les matières du préréglage appliquées |
| Vue Dos | bracelet masqué, fond saphir et mouvement lisibles |
| Rechargement du modèle | **une seule** requête `.glb` sur toute la session |
| Sauvegarde locale | configuration retrouvée dans `localStorage` |

### Automatisés (Playwright, build de production)

`npm run test:e2e` : **8/8 réussis** (desktop 1440×900 + Pixel 7) : aucune erreur console, une seule requête GLB, sélection des options, lien de partage qui restaure la configuration, captures d'écran. En production, l'accès de diagnostic à la scène est désactivé : ces tests y vérifient l'état de l'interface ; l'état de la scène a été vérifié en dev (tableau ci-dessus).

### Mesures indicatives (production locale, Mac de développement, sans bridage réseau ni CPU)

| Mesure | Valeur | Remarque |
|---|---|---|
| LCP | 544 ms | Objectif ≤ 2,5 s ; à remesurer avec bridage mobile |
| CLS | 0 | — |
| Montre affichée (shaders compilés) | ~0,8 s (desktop) ; > 4 s en émulation mobile | Le premier rendu mobile est à optimiser |
| GLB transféré | 773 Ko (gzip) | Fichier : 1,96 Mo |
| JS transféré (page configurateur) | 456 Ko | Le chunk 3D est chargé à la demande |
| FPS | **Non mesuré de façon fiable** | Le panneau de navigateur intégré bride `requestAnimationFrame` ; à mesurer dans un navigateur au premier plan |

## 4. Problèmes connus

1. **Motif pointillé sur la tranche du bracelet métal** (probable z-fighting entre faces coïncidentes `Maillons` / `Embouts`) : à vérifier dans Blender.
2. Finitions procédurales (côtes de Genève, perlage, soleillé fin) **approximées** par l'anisotropie : un bake de textures est nécessaire pour atteindre la qualité Cycles.
3. Le premier affichage mobile est lent (compilation des shaders) : précompiler par variante visible et simplifier les matériaux sur mobile.
4. Avertissement `THREE.Clock` déprécié : il provient de @react-three/fiber avec three 0.187, pas de notre code.
5. Contraste : `--fg-subtle` (#777A7D) donne 4,61:1 sur le noir (AA OK) mais 3,95:1 sur le graphite (AA échoue pour le texte courant) ; ne pas l'utiliser en texte sur `--bg-raised`.
6. Gravure personnalisée, capture du rendu en fichier et panier : prévus (phases 9-10). La capture PNG fonctionne, la gravure n'est pas encore branchée.
