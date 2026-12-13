---
name: visual-quality-review
description: Revue visuelle de niveau agence pour le site horloger — captures reproductibles (Playwright, DevTools) aux largeurs de référence, comparaison rendu web vs rendu Cycles de référence, grille notée (composition, typographie, matières, lumière, aliasing, couleur, mouvement, cohérence, anti-générique), classement des défauts par sévérité avec propriétaire. À utiliser avant toute livraison d'écran, de plan 3D ou de séquence animée, quand on demande « est-ce premium ? », une critique visuelle, une comparaison avant/après ou une validation esthétique.
---

# Revue visuelle (preuves d'abord)

Complète le skill global `revue-qualite-premium` (autocritique, avocat du diable, test anti-générique) : ici, la méthode de capture et la grille propres au projet. Une revue sans captures n'est pas une revue.

## 1. Préparer des captures reproductibles
Conditions : build de production, modèle chargé (`[data-ready="true"]` présent), rotation automatique coupée et mécanisme figé via un paramètre de capture (`?capture=1`, contrat à implémenter par le webgl/fullstack), polices chargées.
```ts
// tests/visual/capture.spec.ts (propriété qa-performance-engineer)
import { test, expect } from "@playwright/test";
const VIEWS = [
  { name: "hero", path: "/?capture=1" },
  { name: "configurateur", path: "/configurateur?capture=1" },
  { name: "recapitulatif", path: "/recapitulatif?capture=1" },
];
for (const v of VIEWS) {
  test(`capture ${v.name}`, async ({ page }, info) => {
    await page.goto(v.path);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 45_000 });
    await page.screenshot({ path: `tests/reports/captures/${info.project.name}/${v.name}.png` });
  });
}
```
```bash
cd 05_DIGITAL/site-web
npx playwright test tests/visual --project=desktop --project=mobile
```
Pour le scrollytelling : capturer chaque chapitre à des positions de scroll fixes (`window.scrollTo(0, y)` puis attente de 2 frames), à l'aller puis au retour.
Sans suite de tests : outils MCP Playwright (`browser_resize`, `browser_take_screenshot`) ou Chrome DevTools (`take_screenshot`), après avoir vérifié qu'ils répondent.

## 2. Comparer web vs référence Cycles
Pour chaque plan clé, rendu Cycles (`04_PRODUIT_3D/rendus/`, skill `watch-rendering`) et capture web au même cadrage, mis côte à côte. Observer dans l'ordre : silhouette des reflets sur la carrure, lisibilité du cadran, séparation des matières (poli / brossé / céramique), noirs (bouchés ?), blancs (brûlés ?), ombre de contact.

## 3. Grille notée (0 = défaut, 1 = acceptable, 2 = niveau agence)
| Critère | Questions de contrôle |
|---|---|
| Composition | Un sujet par écran ? Montre bien cadrée, marges cohérentes avec la grille ? |
| Typographie | Hiérarchie nette, échelle respectée, pas de veuves/orphelines sur titres, interlettrage des capitales juste ? |
| Matières | Acier poli lisible par ses reflets, brossé distinct, céramique avec vernis, saphir perceptible sans masquer le cadran ? |
| Lumière | Filets sur la carrure, pas de métal noir ou gris plat, contre-jour qui détache la silhouette du fond #090909 ? |
| Qualité d'image | Aliasing des arêtes, scintillement des index, z-fighting, banding des dégradés sombres, artefacts de transmission ? |
| Couleur | Palette respectée, finitions fidèles à leurs noms, cohérence avec le rendu Cycles ? |
| Mouvement | Vitesse et courbes cohérentes, aucune saccade visible, reduced-motion propre ? |
| Cohérence | Mêmes composants, mêmes filets, mêmes états d'un écran à l'autre ? |
| Anti-générique | Aucun interdit (cartes arrondies en série, dégradés décoratifs, néon, UI SaaS, textes longs) ? |
| Accessibilité visible | Contraste calculé, focus visible, textes ≥ 16 px en mobile ? |
Score sur 20 ; tout critère à 0 bloque la livraison, quel que soit le total.

## 4. Consigner les défauts
Format (fichier `tests/reports/AAAA-MM-JJ-revue-visuelle.md` ou retour au coordinateur) :
```
[S1|S2|S3] <écran> @ <largeur> — <défaut observé> — preuve : <capture> — propriétaire présumé : <agent> — correction suggérée
```
- S1 : casse la perception premium ou la lisibilité (métal noir, texte illisible, saut de mise en page).
- S2 : visible par un œil attentif (aliasing, alignement décalé, courbe d'animation incohérente).
- S3 : finition (micro-espacement, nuance de filet).

## 5. Autocritique finale
- Qu'est-ce qu'un directeur artistique de maison horlogère reprocherait en premier ?
- Qu'est-ce qui ressemble à un gabarit ou à un rendu généré ?
- Qu'est-ce qui a été affirmé sans capture ou sans mesure ? → le retirer ou le marquer « supposé ».

## Pièges
- Juger sur `next dev` ou avant chargement des polices : faux défauts.
- Captures avec rotation automatique active : comparaisons impossibles.
- Ne regarder que le desktop : la majorité des défauts graves apparaît à 375 px.
- Confondre préférence personnelle et défaut : chaque remarque cite un critère de la grille.

## Checklist
- [ ] Captures desktop + mobile (+ tablette si pertinent) pour chaque écran revu
- [ ] Comparaison côte à côte avec la référence Cycles pour chaque plan 3D clé
- [ ] Grille remplie, aucun critère à 0
- [ ] Défauts consignés avec sévérité, preuve, propriétaire
- [ ] Autocritique écrite

## Références
- https://playwright.dev/docs/screenshots — https://playwright.dev/docs/test-snapshots
- https://www.w3.org/WAI/WCAG22/quickref/ — https://threejs.org/manual/#en/tips (aliasing, pixel ratio)
