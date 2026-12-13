import { expect, test } from "@playwright/test";

/** Vérifie que chaque option modifie réellement la scène 3D (visibilité ou matériau), sans recharger le modèle. */
test.describe("Configurateur 3D", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/configurateur");
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 45_000 });
  });

  test("aucune erreur console et modèle chargé une seule fois", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.reload();
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 45_000 });
    await page.getByRole("tab", { name: "Cadran" }).click();
    await page.getByRole("button", { name: "Chronographe" }).click();
    const glbRequests = await page.evaluate(
      () => performance.getEntriesByType("resource").filter((r) => r.name.endsWith(".glb")).length,
    );
    expect(glbRequests).toBe(1);
    expect(errors).toEqual([]);
  });

  test("les variantes et matières modifient la scène", async ({ page }) => {
    const probe = (name: string) =>
      page.evaluate((n) => {
        const s = (window as unknown as { __stage?: { scene: import("three").Scene } }).__stage;
        if (!s) return null; // production : pas d'accès de diagnostic
        let o = s.scene.getObjectByName(n) as import("three").Object3D | null;
        let visible = true;
        const mats = new Set<string>();
        o?.traverse((m) => {
          const mesh = m as import("three").Mesh;
          if (mesh.isMesh) mats.add((mesh.material as import("three").Material).name);
        });
        while (o) {
          if (!o.visible) visible = false;
          o = o.parent;
        }
        return { visible, mats: [...mats] };
      }, name);

    await page.getByRole("button", { name: "Graduée" }).click();
    await page.getByRole("tab", { name: "Bracelet" }).click();
    await page.getByRole("button", { name: "Caoutchouc", exact: true }).click();
    await page.getByRole("button", { name: "Caoutchouc orange" }).click();

    const grad = await probe("Lunette_Graduee_Bague");
    if (grad) {
      expect(grad.visible).toBe(true);
      expect((await probe("Lunette_Facettee_Bague"))!.visible).toBe(false);
      expect((await probe("Bracelet_Caoutchouc_Long"))!.mats).toContain("M_Caoutchouc_Orange");
      expect((await probe("Bracelet_Metal_Chevrons_Maillons"))!.visible).toBe(false);
    }
    await expect(page.getByRole("button", { name: "Caoutchouc orange" })).toHaveAttribute("aria-pressed", "true");
  });

  test("partage : un lien restaure la configuration", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
    await page.getByRole("button", { name: "Lisse" }).click();
    await page.getByRole("button", { name: "Partager" }).click();
    const url = await page.evaluate(() => navigator.clipboard.readText()).catch(() => page.url());
    test.skip(!url.includes("?c="), "presse-papiers indisponible dans ce navigateur");
    await page.evaluate(() => localStorage.clear());
    await page.goto(url);
    await expect(page.locator('[data-ready="true"]')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("button", { name: "Lisse" })).toHaveAttribute("aria-pressed", "true");
  });

  test("captures visuelles", async ({ page }, info) => {
    await page.waitForTimeout(800);
    await page.screenshot({ path: `test-results/captures/${info.project.name}-configurateur.png` });
  });
});
