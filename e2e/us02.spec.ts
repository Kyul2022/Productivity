import { expect, test } from "@playwright/test";

function uniquePhone() {
  const suffix = `${Math.floor(Math.random() * 1e8)}`.padStart(8, "0");
  return `6${suffix}`;
}

async function register(page: import("@playwright/test").Page, name: string, phone: string, pin: string) {
  await page.goto("/inscription");
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Téléphone").fill(phone);
  await page.getByLabel("PIN").fill(pin);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByRole("heading", { name: `Bonjour ${name}` })).toBeVisible();
}

async function logoutFromProfile(page: import("@playwright/test").Page) {
  await page.getByRole("link", { name: "Profil" }).click();
  await expect(page.getByRole("heading", { name: "Profil" })).toBeVisible();
  const [logoutResponse] = await Promise.all([
    page.waitForResponse((response) => response.url().includes("/api/auth/logout")),
    page.getByRole("button", { name: "Déconnexion" }).click(),
  ]);
  expect(logoutResponse.status()).toBe(204);
}

test.describe("US02 coach account", () => {
  test("U02-E1 lets the coach create an account, sign in and sign out", async ({ page }) => {
    const phone = uniquePhone();
    await register(page, "Amina", phone, "123456");
    expect((await page.request.get("/api/auth/me")).ok()).toBeTruthy();
    await logoutFromProfile(page);
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
    expect((await page.request.get("/api/auth/me")).status()).toBe(401);

    await page.getByLabel("Téléphone").fill(phone);
    await page.getByLabel("PIN").fill("123456");
    await page.getByRole("button", { name: "Entrer" }).click();
    await expect(page.getByRole("heading", { name: "Bonjour Amina" })).toBeVisible();
    expect((await page.request.get("/api/auth/me")).ok()).toBeTruthy();
    await logoutFromProfile(page);
    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
    expect((await page.request.get("/api/auth/me")).status()).toBe(401);
  });

  test("U02-E2 uses a telephone field and a numeric PIN keyboard", async ({ page }) => {
    await page.goto("/inscription");
    await expect(page.getByLabel("Téléphone")).toHaveAttribute("type", "tel");
    await expect(page.getByLabel("PIN")).toHaveAttribute("inputmode", "numeric");

    await page.goto("/connexion");
    await expect(page.getByLabel("Téléphone")).toHaveAttribute("type", "tel");
    await expect(page.getByLabel("PIN")).toHaveAttribute("inputmode", "numeric");
  });

  test("U02-E3 gives each coach a distinct group", async ({ page }) => {
    const phoneA = uniquePhone();
    const phoneB = uniquePhone();

    await register(page, "Coach A", phoneA, "123456");
    const meA = await page.request.get("/api/auth/me");
    expect(meA.ok()).toBeTruthy();
    const groupA = ((await meA.json()) as { group: { id: string } }).group.id;
    await logoutFromProfile(page);

    await register(page, "Coach B", phoneB, "654321");
    const meB = await page.request.get("/api/auth/me");
    expect(meB.ok()).toBeTruthy();
    const groupB = ((await meB.json()) as { group: { id: string } }).group.id;

    expect(groupA).toBeTruthy();
    expect(groupB).toBeTruthy();
    expect(groupA).not.toBe(groupB);
  });

  test("U02-E4 shows a PIN error under the field", async ({ page }) => {
    await page.goto("/inscription");
    await page.getByLabel("Nom").fill("Amina");
    await page.getByLabel("Téléphone").fill(uniquePhone());
    await page.getByLabel("PIN").fill("12345");
    await page.getByRole("button", { name: "Créer mon compte" }).click();
    const pinField = page.locator("label.field", { hasText: "PIN" });
    await expect(pinField.getByText("Le PIN doit contenir exactement 6 chiffres.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Créer un compte coach" })).toBeVisible();
  });

  test("U02-E5 stays logged out even if a session refresh finishes late", async ({ page }) => {
    const phone = uniquePhone();
    await register(page, "Coach Course", phone, "123456");

    let delayMe = false;
    await page.route("**/api/auth/me", async (route) => {
      try {
        const response = await route.fetch();
        if (delayMe) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
        await route.fulfill({ response });
      } catch {
        // The page can close while a session refresh is still in flight.
      }
    });

    try {
      await page.getByRole("link", { name: "Profil" }).click();
      await expect(page.getByRole("heading", { name: "Profil" })).toBeVisible();
      delayMe = true;
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await page.waitForTimeout(200);
      await page.getByRole("button", { name: "Déconnexion" }).click();
      await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
      await page.waitForTimeout(2000);
      await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
      expect((await page.request.get("/api/auth/me")).status()).toBe(401);
    } finally {
      delayMe = false;
      await page.unrouteAll({ behavior: "ignoreErrors" });
    }
  });

  test("U02-X4 keeps the session cookie out of document.cookie", async ({ page }) => {
    await register(page, "Coach Cookie", uniquePhone(), "123456");
    const cookies = await page.evaluate(() => document.cookie);
    expect(cookies).not.toContain("achieve_session");
  });
});
