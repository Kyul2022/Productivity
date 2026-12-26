import { expect, test } from "@playwright/test";

const widths = [320, 360, 390, 430, 768, 1280];

test.describe("US00 homepage", () => {
  test("U00-E1 shows the French homepage on a 390 px phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Achieve" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bienvenue sur Achieve" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Commencer" })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow).toBe(false);

    const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(fontFamily.toLowerCase()).toContain("plus jakarta sans");
  });

  test("U00-E2 stays usable at required widths", async ({ page }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: width >= 768 ? 800 : 740 });
      await page.goto("/");
      const button = page.getByRole("button", { name: "Commencer" });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow).toBe(false);

      await page.setViewportSize({ width: width >= 768 ? 800 : 740, height: width });
      await page.goto("/");
      await expect(page.getByRole("heading", { name: "Bienvenue sur Achieve" })).toBeVisible();
    }
  });

  test("U00-E3 displays on Android and iPhone profiles", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Bienvenue sur Achieve" })).toBeVisible();
  });

  test("U00-E4 serves the dev app on port 8080", async ({ page }) => {
    const response = await page.goto("http://127.0.0.1:8080/");
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole("heading", { name: "Bienvenue sur Achieve" })).toBeVisible();
    const viteClient = await page.request.get("http://127.0.0.1:8080/@vite/client");
    expect(viteClient.ok()).toBeTruthy();
  });
});
