---
name: luxury-web-design
description: Design web de luxe horloger en minimalisme éditorial — grille, échelle typographique en clamp(), usage sémantique de la palette provisoire (noir, graphite, acier, argent, ivoire), composants signature non génériques (filets, légendes numérotées, fiche technique), états, contraste WCAG, variables de marque centralisées. À utiliser pour concevoir ou coder une page, une section, un composant d'interface, des tokens visuels, ou quand un rendu « fait IA », trop SaaS ou trop chargé doit être corrigé.
---

# Design web de luxe (éditorial, non générique)

Skills globaux à mobiliser plutôt que dupliquer : `direction-artistique-originale` (territoire, test anti-générique), `design-system-tokens` (architecture des tokens), `frontend-design`, `accessibility`, `revue-qualite-premium`. Ce skill fixe les règles propres au projet.

## Principes
1. **La montre est l'image.** Un seul sujet par écran ; le reste se tait.
2. **Le vide est une matière.** Marges généreuses, colonnes de texte étroites, respirations verticales franches.
3. **La typographie porte la marque** tant que le logo n'existe pas : contraste d'échelle fort (titre très grand / texte courant petit et précis).
4. **Précision horlogère** : filets fins, alignements stricts sur la grille, chiffres tabulaires, légendes techniques.
5. **Rien d'inventé** : aucun nom de marque, slogan, chiffre, récompense, citation. Placeholders explicites lus depuis `src/config/brand.ts`.

## Interdits (vérifiés en revue)
Cartes arrondies en série, ombres portées décoratives, dégradés décoratifs, néon/glow, glassmorphism, icônes génériques en pastilles, boutons pilule colorés, badges « Nouveau », compteurs animés, textes marketing longs, emojis, carrousels automatiques, couples typographiques par défaut sans justification.

## Procédure
1. Lire `src/config/brand.ts`, `src/styles/tokens.css`, la charte `03_DIRECTION_ARTISTIQUE/` (si validée).
2. Définir la **grille** : 12 colonnes desktop, 6 tablette, 4 mobile ; gouttière et marges en tokens ; alignements asymétriques assumés (ex. texte en colonnes 2-5, image 6-12).
3. Partir des **tokens en place** (`src/styles/tokens.css`, lus le 2026-12-13) au lieu d'en créer de parallèles :
   primitives `--c-noir/graphite/acier/argent/ivoire` ; sémantiques `--bg`, `--bg-raised`, `--fg`, `--fg-muted`, `--fg-subtle`, `--line`, `--line-strong`, `--focus` ; polices `--font-display` (Newsreader), `--font-text` (Hanken Grotesk), `--font-mono` (IBM Plex Mono) via `next/font` ; échelle `--fs-micro` … `--fs-display` (titres en `clamp()`) ; espacements `--s-1` … `--s-24` ; mouvement `--ease-precise`, `--dur-fast/base/slow` (mis à 0 en reduced-motion) ; `--radius: 0`.
   Toute nouvelle valeur passe par un token (proposition au luxury-creative-director, propriétaire en conception). Exemple d'extension cohérente :
```css
.caption { font: 400 var(--fs-micro)/1.4 var(--font-text); letter-spacing: var(--tracking-label); text-transform: uppercase; color: var(--fg-muted); }
.spec    { font-family: var(--font-mono); font-variant-numeric: tabular-nums lining-nums; }
.rule    { border-top: 1px solid var(--line); }
[data-theme="ivoire"] { --bg: var(--c-ivoire); --fg: var(--c-noir); --fg-muted: var(--c-graphite); }
```
4. **Contraste** : `--fg-subtle` (acier #777A7D) sur `--bg` (#090909) est proche du seuil AA 4,5:1 et vraisemblablement sous le seuil sur `--bg-raised` (#1C1C1C) : le réserver aux filets, légendes non essentielles ou grands textes, après calcul avec un outil (valeurs consignées). `--fs-body` vaut 15 px : vérifier la lisibilité mobile (16 px recommandé pour le texte courant long).
5. **Composants signature** (à décliner, pas à copier) :
   - Filet 1 px + numéro de chapitre (« 03 — Boîtier ») en petites capitales.
   - Fiche technique en tableau sémantique `<dl>`/`<table>`, chiffres tabulaires, valeurs `[À FOURNIR]` tant que non données.
   - Bouton textuel souligné (soulignement animé en `transform: scaleX`), état focus visible épais.
   - Légendes de plans 3D alignées sur la grille, jamais en surimpression illisible.
6. **États** : défaut, survol, focus-visible, actif, désactivé (avec raison), chargement (pas de spinner générique : texte sobre ou trait de progression).
7. **Mobile** : la hiérarchie se simplifie (un titre, une phrase, l'objet) ; aucun texte < 16 px pour le courant ; cibles tactiles ≥ 44 px visées.
8. **Revue** : passer le skill `visual-quality-review` et le test anti-générique de `revue-qualite-premium`.

## Gabarit de chapitre (structure sémantique)
```html
<section class="chapter" aria-labelledby="ch-03" data-chapter="3">
  <p class="caption"><span class="spec">03</span> — Boîtier</p>
  <h2 id="ch-03">{titre court, validé}</h2>
  <p class="lede">{une phrase factuelle}</p>
  <dl class="spec-sheet">
    <div><dt>Lunette</dt><dd>[À FOURNIR]</dd></div>
    <div><dt>Diamètre</dt><dd class="spec">[À FOURNIR]</dd></div>
  </dl>
</section>
```
Une section = un titre réel lisible sans 3D ni animation ; la fiche technique reste vide (`[À FOURNIR]`) tant que les données ne sont pas fournies.

## Ton éditorial
Typographie française : espace insécable (U+202F ou U+00A0) avant « ; : ! ? » et à l'intérieur des guillemets « », apostrophe typographique ’.
Phrases courtes, factuelles, au présent. Une idée par bloc. Pas de superlatifs (« ultime », « révolutionnaire »). Vocabulaire horloger exact (lunette, rehaut, carrure, cornes, masse oscillante, tourbillon volant) ; pas de caractéristique technique non fournie.

## Pièges
- Contraste insuffisant des textes gris sur fond sombre (élégant à l'œil, illisible en pratique).
- Petites capitales trop petites sur mobile ; interlettrage excessif sur les longs textes.
- Échelle typographique sans palier intermédiaire : sauts brutaux entre breakpoints.
- Mettre le canvas WebGL comme seul contenu du hero (LCP et accessibilité dégradés) : titre réel + poster.
- Noms de marque écrits en dur : toujours via `brand.ts` (`brand.name`, `brand.modelName`).
- Tokens parallèles (`--text` à côté de `--fg`, rayons non nuls) : dérive du système ; étendre `tokens.css`, ne pas le doubler.

## Checklist
- [ ] Aucun élément de la liste des interdits
- [ ] Contrastes calculés (outil + valeurs consignées) pour chaque couple texte/fond utilisé
- [ ] 2 familles typographiques maximum, licences vérifiées
- [ ] Grille respectée à 375, 768, 1440 px (captures)
- [ ] Focus visible sur tous les éléments interactifs
- [ ] Aucun texte de marque, chiffre ou promesse inventé
- [ ] Aucune valeur en dur hors `tokens.css` (couleurs, tailles, durées)

## Références
- https://www.w3.org/TR/WCAG22/ — https://webaim.org/resources/contrastchecker/
- https://nextjs.org/docs/app/getting-started/fonts — https://developer.mozilla.org/docs/Web/CSS/clamp
- https://developer.mozilla.org/docs/Web/CSS/font-variant-numeric
