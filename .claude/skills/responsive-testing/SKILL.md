---
name: responsive-testing
description: Tests responsive et multi-appareils du site horloger avec Playwright 1.66 (Chromium seul installé) — projets desktop/laptop/tablette/mobile/reduced-motion, débordements, tiroir mobile du configurateur, gestes tactiles et scroll sur canvas WebGL, orientation, hauteur svh, repli sans WebGL, mesures CLS/LCP par PerformanceObserver, captures. À utiliser pour écrire ou exécuter des tests Playwright, vérifier un écran sur mobile/tablette, tester prefers-reduced-motion ou reproduire un bug d'affichage selon la taille d'écran.
---

# Tests responsive (Playwright)

Propriétaire des fichiers de test : qa-performance-engineer (`05_DIGITAL/site-web/tests/**`, `playwright.config.ts`). Commandes lancées depuis `05_DIGITAL/site-web/`. Seul Chromium est installé : pas de projet WebKit/Firefox sans accord (installation de navigateurs).

## 1. Configuration (étendre l'existant, ne pas la remplacer)
`playwright.config.ts` en place : serveur de production `npm run build && npx next start --port 3212`, `baseURL` `http://localhost:3212`, projets `desktop` (Desktop Chrome 1440 × 900) et `mobile` (Pixel 7). Projets à ajouter (accord du brief requis) :
```ts
// dans projects: [...]
{ name: "laptop",         use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
{ name: "tablet",         use: { browserName: "chromium", viewport: { width: 768, height: 1024 },
                                 deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
{ name: "mobile-small",   use: { browserName: "chromium", viewport: { width: 375, height: 667 },
                                 deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
{ name: "reduced-motion", use: { ...devices["Desktop Chrome"], contextOptions: { reducedMotion: "reduce" } } },
```
WebGL en headless : si le contexte ne se crée pas, essayer `launchOptions: { args: ["--enable-unsafe-swiftshader"] }` ou `--headed` (à vérifier sur la machine). Rendu logiciel = captures valables pour la mise en page, pas pour le FPS.
Signal de chargement à attendre : `await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 45_000 })` (utilisé par `tests/configurator.spec.ts`). Diagnostic hors production : `window.__stage` (`gl`, `scene`, `camera`).

## 2. Commandes (depuis `05_DIGITAL/site-web/`)
```bash
npm run test:e2e                                           # tous les projets
npx playwright test --project=desktop                      # un projet
npx playwright test tests/responsive --project=mobile --project=mobile-small
npx playwright test --project=reduced-motion
npx playwright test --headed --project=desktop             # GPU réel, observation visuelle
npx playwright test --update-snapshots                     # régénérer les références visuelles (après validation)
npx playwright show-report
```

## 3. Tests de base (`tests/responsive/layout.spec.ts`)
```ts
import { test, expect } from "@playwright/test";
const PAGES = ["/", "/configurateur", "/recapitulatif"];
for (const path of PAGES) {
  test(`${path} : aucun débordement horizontal`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
test("configurateur : règle chronographe et lien partagé", async ({ page, context }) => {
  await page.goto("/configurateur");
  await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 45_000 });
  await page.getByRole("radio", { name: /chronographe/i }).first().click();
  await expect(page.getByRole("radio", { name: /poussoirs/i }).first()).toHaveAttribute("aria-checked", "true");
  const shared = page.url();                                   // l'URL porte ?c=...
  const other = await context.newPage();
  await other.goto(shared);
  await expect(other.getByRole("radio", { name: /chronographe/i }).first()).toHaveAttribute("aria-checked", "true");
});
test("reduced-motion : contenu du récit complet", async ({ page }, info) => {
  test.skip(info.project.name !== "reduced-motion");
  await page.goto("/");
  for (const h of await page.getByRole("heading", { level: 2 }).all()) await expect(h).toBeVisible({ visible: true });
  await expect(page.getByRole("link", { name: /configur/i }).first()).toBeVisible();
});
```
Libellés à aligner sur la spec UX réelle ; préférer les rôles et noms accessibles aux sélecteurs CSS.

## 4. Mobile et tactile
- **Scroll sur le canvas** : sur le récit, un balayage vertical sur le canvas doit faire défiler la page.
```ts
test("mobile : le canvas du récit laisse défiler", async ({ page }) => {
  await page.goto("/");
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(200, 400); await page.mouse.wheel(0, 600);   // approx. ; compléter par test manuel tactile
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
});
```
- **Tiroir du configurateur** : ouvert/fermé au toucher et au clavier, la montre reste visible, focus piégé seulement s'il s'agit d'un dialogue modal.
- **Orientation** : `page.setViewportSize({ width: 667, height: 375 })` — hero et tiroir utilisables en paysage.
- **Hauteurs** : sections en `svh`/`dvh` ; vérifier l'absence de saut quand la barre d'adresse se replie (test manuel sur appareil réel, à consigner).
- **Repli sans WebGL** : simuler l'échec (`page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; })`) → poster et contenus présents, aucun écran vide.

## 5. Mesures CLS / LCP (build de production)
```ts
test("accueil : CLS et LCP", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number; __lcp: number };
    w.__cls = 0; w.__lcp = 0;
    type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
    new PerformanceObserver((l) => { for (const e of l.getEntries() as Shift[]) if (!e.hadRecentInput) w.__cls += e.value; })
      .observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { const last = l.getEntries().at(-1); if (last) w.__lcp = last.startTime; })
      .observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("/", { waitUntil: "load" });
  await page.mouse.wheel(0, 3000); await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ cls: (window as any).__cls, lcp: (window as any).__lcp }));
  test.info().annotations.push({ type: "mesure", description: JSON.stringify(r) });
});
```
La somme des `layout-shift` est une borne haute du CLS ; le LCP de laboratoire dépend de la machine et du réseau : consigner les conditions, 3 passes, médiane. Lighthouse via Chrome DevTools MCP (`lighthouse_audit`) en complément.

## Pièges
- Tester sur `next dev` : hydratation et performances non représentatives.
- `isMobile` sans `hasTouch` : comportements tactiles non simulés.
- Attentes à durée fixe au lieu d'un signal applicatif (`[data-ready="true"]`) : tests instables.
- Captures de référence générées avant validation visuelle : on fige un défaut.
- Conclure sur le tactile réel à partir d'une émulation : marquer « déduit », tester sur appareil.

## Checklist
- [ ] Projets `desktop`, `mobile` (+ ajoutés) exécutés, sorties consignées
- [ ] Aucun débordement horizontal sur toutes les pages et largeurs
- [ ] Règle chronographe et lien partagé vérifiés sur desktop et mobile
- [ ] Reduced-motion : contenu complet, aucune animation liée au scroll
- [ ] Repli sans WebGL fonctionnel
- [ ] CLS/LCP mesurés sur build de production, conditions notées

## Références
- https://playwright.dev/docs/test-configuration — https://playwright.dev/docs/emulation — https://playwright.dev/docs/api/class-page#page-emulate-media
- https://web.dev/articles/lcp — https://web.dev/articles/cls — https://developer.mozilla.org/docs/Web/API/LayoutShift
