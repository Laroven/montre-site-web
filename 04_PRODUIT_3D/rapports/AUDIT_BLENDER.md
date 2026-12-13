# Audit du fichier `montre.blend`

- **Date** : 13/12/2026
- **Fichier audité** : `~/Downloads/montre.blend` (3 085 139 octets, modifié le 12/12/2026), copié en lecture seule dans `04_PRODUIT_3D/source/montre_ORIGINAL_ne_pas_modifier.blend`
- **Empreinte SHA-256** : `70c42a7c2c45ab00dd2d060dc05aef7344874b30a10973c6c8722d332e43ab0f`. Vérifiée identique après chaque export : l'original n'a jamais été modifié.
- **Outil** : Blender 5.3.1 (build du 08/12/2026) en ligne de commande (`-b --factory-startup`), script `scripts/audit_blend.py`. Données brutes : `audit_brut_montre.json`.
- **Sécurité** : le fichier embarque 5 scripts Python. Blender les a **bloqués** (« scripts disabled »). Je les ai **lus**, pas exécutés.

## 1. Scène

| Élément | Valeur |
|---|---|
| Scènes | 1 (`Scene`) |
| Moteur | Cycles (256 échantillons et débruitage, d'après le LISEZ-MOI interne) |
| Unités | Métrique, longueur en **millimètres**, échelle 1.0 (les objets mesurent donc environ 0,045 m) |
| Caméra | `Camera_Produit`, focale 85 mm, profondeur de champ sur l'empty `Mise_Au_Point` |
| Monde | `World_Studio` (dégradé sombre) ; `World` non utilisé |
| Animations | **Aucune action** : les mouvements (aiguilles, tourbillon, balancier) sont pilotés par des *drivers*, qui ne s'exportent pas en glTF |
| Bibliothèques liées | Aucune |
| Dépendance manquante | `interior.exr`, HDRI CC0 livrée avec Blender, référencée par un **chemin Windows** (`Program Files (x86)/Steam/...`), donc non résolue sur ce Mac alors que le fichier existe dans l'installation Blender locale (`.../Blender.app/.../datafiles/studiolights/world/`). Sans effet sur l'export Web. Pour Cycles : repointer le chemin, ou utiliser l'éclairage `Studio` déjà présent |

## 2. Collections et modèles

Le fichier contient **deux montres** :

| Collection | Statut | Contenu |
|---|---|---|
| `Montre` | **Modèle actuel** (sport-luxe 42 mm d'après le LISEZ-MOI) | 7 slots de personnalisation, mouvement visible au dos, tourbillon squelette |
| `Montre_Classique` | Archivée, exclue du View Layer | Ancienne version classique (lunettes lisse, plongée et cannelée ; aiguilles dauphine, glaive et bâton ; bracelets cuir, métal et NATO) |
| `Studio` | Actif | Cyclorama, softbox, strips, contre-jour, cartes de reflet invisibles à la caméra |
| `Studio_Ancien` | Exclu | Ancien éclairage |

> **Hypothèse à confirmer** : j'ai considéré `Montre` (la sport) comme **votre véritable montre**, comme l'indique le LISEZ-MOI interne. Seule celle-ci est exportée. La classique peut l'être aussi avec `--root Montre_Classique`.

## 3. Structure configurable (`Montre`)

| Slot | Variantes | Par défaut (fichier) |
|---|---|---|
| `Slot_Lunette` | Lunette_Facettee (10 pans), Lunette_Graduee, Lunette_Lisse | Facettée |
| `Slot_Cadran` | Cadran_Squelette (tourbillon volant), Cadran_Chrono, Cadran_Alveoles | Squelette |
| `Slot_Aiguilles` | Aiguilles_Squelette, Aiguilles_Sport | Squelette |
| `Slot_Bracelet` | Bracelet_Metal_Chevrons, Bracelet_Caoutchouc, Bracelet_Textile | Métal à chevrons |
| `Slot_Options_Boitier` | Option_Poussoirs_Chrono, Option_Sans_Poussoirs | Sans (règle : chrono ⇒ poussoirs) |
| `Slot_Boitier` | fixe | Carrure, fond saphir, 6 vis, gravures, mouvement arrière, masse oscillante, couronne |
| `Slot_Rehaut` | fixe | Rehaut, graduations, `Emplacement_Logo` (empty réservé au logo) |

- **Rôles matière** : chaque mesh porte une propriété `roles` (ex. `0:boitier,1:poli,2:cornes,3:poli`), soit **23 rôles** : boitier, cornes, poli, lunette, verre, accent, cadran, rehaut, sous_cadran, impression, index, aiguilles, lume, bracelet, bracelet_metal, couture, doublure, ponts, rouages, platine, tourbillon, vis, gravure.
- **Règle « polis assortis »** (`poli_suit` sur `Boitier_Carrure`) : les surfaces polies peuvent suivre la matière de leur pièce. Elle est reproduite sur le Web.
- **Bibliothèque** : **105 matériaux `M_*`** procéduraux, protégés par fake user. Familles détectées : soleillé (13), caoutchouc (12), brossé (9), céramique (7), fils (7), poli (6), impression (5), luminova (5), côtes de Genève (4), azuré (4), tissu (4), cuir (3), verre (3), alcantara (2), aventurine, nacre, météorite, carbone forgé, bronze, perlage…
- **8 préréglages** : Pétrole, Nuit totale, Glacier, Bronze explorateur, Racing carbone, Prestige or rose, Aventurine, Météorite.
- **Gravure personnalisée** : objet `Fond_Gravure_Perso` (texte libre de 26 caractères au dos).

## 4. Géométrie (montre `Montre`, modificateurs appliqués)

| Mesure | Triangles |
|---|---|
| Pièces fixes | 52 370 |
| Toutes variantes cumulées | 141 922 |
| **Total exporté** | **194 292** |
| **Configuration par défaut affichée** | **119 628** |
| Configuration la plus lourde (squelette, caoutchouc, graduée) | 133 810 |

Variantes les plus lourdes : Cadran_Squelette 57 156 ; Cadran_Chrono 20 930 ; Cadran_Alveoles 15 190 ; Bracelet_Caoutchouc 15 024.

- **Modificateurs** : *Bevel* sur 20 objets environ, appliqués à l'export.
- **UV** : seulement sur les textes et marquages. Le script d'export ajoute une projection planaire `UV_Planaire`, centrée sur l'axe de la montre, aux autres pièces.
- **Origines** : les aiguilles et les rouages ont leur pivot au centre de rotation, avec rotation sur le Z local (vérifié sur le Web : l'heure réelle s'affiche correctement).

## 5. Points d'attention et propositions

| Constat | Impact | Proposition |
|---|---|---|
| Le script `montre_configurateur.py` référence un `Slot_Index` absent de la montre sport (les index font partie de chaque cadran) | Aucun sur le Web | À signaler à l'auteur du script |
| 7 pièces du squelette sans aucun rôle, soit 35 slots matière sans rôle en tout (rubis, fentes, aciers du tourbillon, slots vides) (cliquet, remontoir, rochet, roue de couronne, ancre, échappement, spiral) | Ces pièces gardent leur matière d'origine | Ajouter `roles` si elles doivent suivre « rouages » ou « vis » |
| Textures procédurales (brossage, soleillé, côtes de Genève, perlage) non exportables en glTF | Rendu Web moins riche que Cycles | Recréées en code (anisotropie). Étape suivante : *bake* des cartes normal/roughness |
| Mouvement par drivers | Non exporté | Recréé en code (aiguilles à l'heure réelle, tourbillon 1 tour/min) |
| HDRI référencée avec un chemin Windows absent | Rendu Cycles sans cette HDRI | HDRI CC0 ou studio interne |
| Le README interne parle d'export **Unity/FBX** | Le choix technique a changé (Web) | À confirmer en équipe ; voir DECISIONS |
| Mouvement au dos : platine, ponts, balancier, masse. **Pas de mécanisme complet entre cadran et fond** sur les cadrans Chrono et Alvéoles | La vue éclatée montrera ce qui existe, sans rien inventer | Modéliser un mouvement intermédiaire si l'équipe le souhaite |

## 6. Possibilités de personnalisation exploitables

Toutes sont **déjà modélisées** et donc utilisables immédiatement : formes de lunette (3), cadran (3), aiguilles (2), bracelet (3 styles × matières), poussoirs (règle automatique), matières sur 23 rôles, polis assortis, gravure du fond (à brancher), emplacement du logo réservé.
