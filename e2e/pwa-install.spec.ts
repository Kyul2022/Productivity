import { expect, test } from "@playwright/test";

test.describe("PWA install", () => {
  test("shows the install option on the welcome page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Installer Achieve" })).toBeVisible();
    const box = await page.getByRole("button", { name: "Installer Achieve" }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);

    const userAgent = await page.evaluate(() => navigator.userAgent);
    if (/iphone|ipad|ipod/i.test(userAgent)) {
      await expect(page.getByText("Sur iPhone : touchez Partager, puis Sur l’écran d’accueil.")).toBeVisible();
    }
  });

  test("serves a French web manifest", async ({ page }) => {
    const response = await page.request.get("/manifest.webmanifest");
    expect(response.ok()).toBeTruthy();
    const manifest = (await response.json()) as { name?: string; display?: string; lang?: string };
    expect(manifest.name).toBe("Achieve");
    expect(manifest.display).toBe("standalone");
    expect(manifest.lang).toBe("fr");
  });
});
