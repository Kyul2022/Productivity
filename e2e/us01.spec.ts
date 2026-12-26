import { expect, test } from "@playwright/test";

function uniquePhone() {
  const suffix = `${Math.floor(Math.random() * 1e8)}`.padStart(8, "0");
  return `6${suffix}`;
}

async function registerCoach(page: import("@playwright/test").Page, name: string, phone: string, pin: string) {
  await page.goto("/inscription");
  await page.getByLabel("Nom").fill(name);
  await page.getByLabel("Téléphone").fill(phone);
  await page.getByLabel("PIN").fill(pin);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByRole("heading", { name: `Bonjour ${name}` })).toBeVisible();
}

test.describe("US01 invitation", () => {
  test("U01-E1 lets the coach invite a member who then joins the app", async ({ page, browser }) => {
    const coachPhone = uniquePhone();
    const memberPhone = uniquePhone();
    await registerCoach(page, "Coach Invite", coachPhone, "123456");

    await page.getByRole("link", { name: "Groupe" }).click();
    await page.getByRole("button", { name: "Inviter un membre" }).click();
    const link = page.locator("code.invite-link");
    await expect(link).toBeVisible();
    const url = (await link.textContent()) ?? "";
    expect(url).toContain("/invitation/");

    const memberContext = await browser.newContext({
      ignoreHTTPSErrors: true,
      baseURL: "https://localhost:8082",
    });
    const memberPage = await memberContext.newPage();
    await memberPage.goto(url);
    await expect(memberPage.getByRole("heading", { name: "Rejoindre le groupe" })).toBeVisible();
    await memberPage.getByLabel("Nom").fill("Membre Invite");
    await memberPage.getByLabel("Téléphone").fill(memberPhone);
    await memberPage.getByLabel("PIN").fill("654321");
    await memberPage.getByRole("button", { name: "Rejoindre" }).click();
    await expect(memberPage.getByRole("heading", { name: "Bonjour Membre Invite" })).toBeVisible();
    expect((await memberPage.request.get("/api/auth/me")).ok()).toBeTruthy();
    const me = await memberPage.request.get("/api/auth/me");
    expect(((await me.json()) as { role: string }).role).toBe("member");
    await memberContext.close();
  });

  test("U01-E2 disconnects a session opened before the PIN change", async ({ page, browser }) => {
    const coachPhone = uniquePhone();
    const memberPhone = uniquePhone();
    await registerCoach(page, "Coach Reset", coachPhone, "123456");
    await page.getByRole("link", { name: "Groupe" }).click();
    await page.getByRole("button", { name: "Inviter un membre" }).click();
    const joinUrl = (await page.locator("code.invite-link").textContent()) ?? "";

    const memberContext = await browser.newContext({
      ignoreHTTPSErrors: true,
      baseURL: "https://localhost:8082",
    });
    const memberPage = await memberContext.newPage();
    await memberPage.goto(joinUrl);
    await memberPage.getByLabel("Nom").fill("Membre Reset");
    await memberPage.getByLabel("Téléphone").fill(memberPhone);
    await memberPage.getByLabel("PIN").fill("111111");
    await memberPage.getByRole("button", { name: "Rejoindre" }).click();
    await expect(memberPage.getByRole("heading", { name: "Bonjour Membre Reset" })).toBeVisible();

    await page.reload();
    await page.getByRole("link", { name: "Groupe" }).click();
    await page.getByRole("link", { name: "Membre Reset" }).click();
    await page.getByRole("tab", { name: "Compte" }).click();
    await page.getByRole("button", { name: "Réinitialiser le PIN" }).click();
    const resetUrl = (await page.locator("code.invite-link").last().textContent()) ?? "";

    const resetContext = await browser.newContext({
      ignoreHTTPSErrors: true,
      baseURL: "https://localhost:8082",
    });
    const resetPage = await resetContext.newPage();
    await resetPage.goto(resetUrl);
    await resetPage.getByLabel("PIN").fill("222222");
    await resetPage.getByRole("button", { name: "Enregistrer le PIN" }).click();
    await expect(resetPage.getByRole("heading", { name: "Connexion" })).toBeVisible();
    await expect(resetPage.getByText("Votre PIN a été modifié. Reconnectez-vous.")).toBeVisible();

    await expect(memberPage.getByRole("heading", { name: "Connexion" })).toBeVisible({ timeout: 10000 });
    expect((await memberPage.request.get("/api/auth/me")).status()).toBe(401);

    await resetPage.getByLabel("Téléphone").fill(memberPhone);
    await resetPage.getByLabel("PIN").fill("222222");
    const loginResponse = resetPage.waitForResponse(
      (response) => response.url().includes("/api/auth/login") && response.request().method() === "POST",
    );
    await resetPage.getByRole("button", { name: "Entrer" }).click();
    expect((await loginResponse).ok()).toBeTruthy();
    await expect(resetPage.getByRole("heading", { name: "Bonjour Membre Reset" })).toBeVisible();

    await memberContext.close();
    await resetContext.close();
  });
});
