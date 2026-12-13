# Décisions techniques — site web

Format : décision · justification · alternative écartée · statut.

| # | Décision | Justification | Écartée | Statut |
|---|---|---|---|---|
| D1 | Next.js 16.5 + React 19.3 + TypeScript | Stack demandée ; rendu statique des pages, découpage du code 3D (`dynamic(..., { ssr: false })`) | Vite seul (pas de routage ni SSR pour le SEO à venir) | Appliquée |
| D2 | React 19.3.1 | La dépendance de pair de @react-three/fiber 9.8.2 est `react >=19 <19.4` (vérifié avec `npm view`) | — | Appliquée |
| D3 | CSS Modules + variables CSS, sans Tailwind | Mise en page éditoriale précise ; tokens modifiables en un seul fichier ; pas de classes utilitaires dans le JSX | Tailwind 4 (possible plus tard) | À valider |
| D4 | GLB unique avec toutes les variantes (1,96 Mo) | Changement instantané sans requête ; taille raisonnable après meshopt | Un GLB par variante (latence à chaque choix) | Appliquée ; à revoir si le modèle grossit |
| D5 | Meshopt plutôt que Draco | Décodage plus rapide, intégré à drei, conserve la quantification | Draco | Appliquée |
| D6 | Matériaux recréés en code depuis `materials.json` | Les nœuds procéduraux Blender ne s'exportent pas en glTF ; cache partagé | Bake complet de textures (prévu en complément) | Appliquée (v1) |
| D7 | Rôle encodé dans le nom et les extras du matériau | Robuste face au dédoublonnage et à l'ordre des primitives | Index de slot (fragile) | Appliquée |
| D8 | Studio en Lightformers, sans HDRI | Aucun fichier sous licence, aucune requête externe, contrôle des reflets | HDRI Poly Haven (CC0), possible en complément | À valider visuellement |
| D9 | Tone mapping AgX | Cohérence avec le rendu Blender (AgX) | ACES | Appliquée |
| D10 | Configuration par défaut = état enregistré dans le fichier Blender | « Notre véritable montre » ; les préréglages du fichier restent proposés | Préréglage « Pétrole » | À valider |
| D11 | Montre exportée : `Montre` (sport) ; `Montre_Classique` ignorée | LISEZ-MOI interne : la classique est archivée | — | **À confirmer par l'équipe** |
| D12 | Vue « Dos » sans bracelet | Le bracelet métal masque le fond saphir et le mouvement | Coupe ou transparence du bracelet | Appliquée |
| D13 | Pas de prix, délai ni garantie | Aucune donnée fournie ; consigne de la mission | — | Appliquée |
| D14 | Blender en CLI plutôt que Blender MCP | Le MCP « live » demande Blender ouvert avec le serveur démarré ; le mode CLI du MCP ne trouve pas l'exécutable (`BLENDER_PATH` non défini) | — | Contournement documenté |
| D15 | Dépôt local `projet-montre` (branche `feature/site-web`) | Le dépôt GitHub de l'équipe n'est pas présent sur la machine et `gh` n'est pas installé | — | **En attente de l'URL du dépôt** |
