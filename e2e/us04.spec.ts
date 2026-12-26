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

async function inviteMember(
  coachPage: import("@playwright/test").Page,
  browser: import("@playwright/test").Browser,
  memberName: string,
  memberPhone: string,
) {
  await coachPage.getByRole("link", { name: "Groupe" }).click();
  await coachPage.getByRole("button", { name: "Inviter un membre" }).click();
  const url = (await coachPage.locator("code.invite-link").textContent()) ?? "";
  const memberContext = await browser.newContext({
    ignoreHTTPSErrors: true,
    baseURL: "https://localhost:8082",
  });
  const memberPage = await memberContext.newPage();
  await memberPage.goto(url);
  await memberPage.getByLabel("Nom").fill(memberName);
  await memberPage.getByLabel("Téléphone").fill(memberPhone);
  await memberPage.getByLabel("PIN").fill("654321");
  await memberPage.getByRole("button", { name: "Rejoindre" }).click();
  await expect(memberPage.getByRole("heading", { name: `Bonjour ${memberName}` })).toBeVisible();
  return { memberContext, memberPage };
}

test.describe("US04 validate habits", () => {
  test("U04-E1 lets the coach validate a habit that the member then sees as active", async ({ page, browser }) => {
    await registerCoach(page, "Coach Validation", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Validation", uniquePhone());

    await memberPage.getByRole("link", { name: "Habitudes", exact: true }).click();
    await expect(memberPage.getByRole("heading", { name: "Mes habitudes" })).toBeVisible();
    await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Boire de l'eau");
    await memberPage.getByRole("button", { name: "Santé" }).click();
    await memberPage.getByRole("button", { name: "Une quantité" }).click();
    await memberPage.getByLabel("Combien ?").fill("1");
    await memberPage.getByLabel("Unité").fill("litre");
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();
    await memberPage.getByRole("tab", { name: "En attente" }).click();
    await expect(memberPage.locator(".habit-meta", { hasText: "en attente" })).toBeVisible();

    await page.getByRole("link", { name: "Groupe" }).click();
    await page.getByRole("link", { name: "Membre Validation" }).click();
    await expect(page.getByRole("heading", { name: "Membre Validation" })).toBeVisible();
    await page.getByRole("tab", { name: "En attente" }).click();
    await expect(page.locator(".habit-name", { hasText: "Boire de l'eau" })).toBeVisible();
    await page.getByLabel("Objectif").fill("2");
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.getByText("Aucune habitude en attente de validation.")).toBeVisible();
    await page.getByRole("tab", { name: "Toutes" }).click();
    await expect(page.locator(".habit-meta", { hasText: "active" })).toBeVisible();

    await memberPage.reload();
    await memberPage.getByRole("link", { name: "Habitudes", exact: true }).click();
    await memberPage.getByRole("tab", { name: "Validées" }).click();
    await expect(memberPage.locator(".habit-name", { hasText: "Boire de l'eau" })).toBeVisible();
    await expect(memberPage.locator(".habit-meta", { hasText: "active" })).toBeVisible();
    await expect(memberPage.locator(".habit-meta", { hasText: "2 litre" })).toBeVisible();
    await memberContext.close();
  });
});
