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

async function proposeAndValidate(
  coachPage: import("@playwright/test").Page,
  memberPage: import("@playwright/test").Page,
  memberName: string,
) {
  await memberPage.getByRole("link", { name: "Habitudes", exact: true }).click();
  await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
  await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Boire de l'eau");
  await memberPage.getByRole("button", { name: "Santé" }).click();
  await memberPage.getByRole("button", { name: "Une quantité" }).click();
  await memberPage.getByLabel("Combien ?").fill("10");
  await memberPage.getByLabel("Unité").fill("verres");
  await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

  await coachPage.getByRole("link", { name: "Groupe" }).click();
  await coachPage.getByRole("link", { name: memberName }).click();
  await coachPage.getByRole("tab", { name: "En attente" }).click();
  await coachPage.getByRole("button", { name: "Valider" }).click();
  await expect(coachPage.getByText("Aucune habitude en attente de validation.")).toBeVisible();
}

test.describe("US07 score and streak", () => {
  test("U07-E1 shows the score out of 100 and the streak after submit", async ({ page, browser }) => {
    test.setTimeout(60000);
    await registerCoach(page, "Coach Score", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Score", uniquePhone());
    await proposeAndValidate(page, memberPage, "Membre Score");

    await memberPage.getByRole("link", { name: "Accueil" }).click();
    await memberPage.getByLabel("Boire de l'eau").fill("10");
    await memberPage.getByLabel("Boire de l'eau").blur();
    await expect(memberPage.locator(".today-row", { hasText: "Boire de l'eau" }).getByText("Vert")).toBeVisible();

    await memberPage.getByRole("button", { name: "Envoyer le bilan" }).click();
    await memberPage.getByRole("button", { name: "Confirmer l'envoi" }).click();
    await expect(memberPage.locator(".submit-done")).toHaveText("Bilan envoyé");
    await expect(memberPage.getByText("100 / 100")).toBeVisible();
    await expect(memberPage.getByText("Score", { exact: true })).toBeVisible();
    await expect(memberPage.getByText("1 jour")).toBeVisible();
    await expect(memberPage.getByText("Série", { exact: true })).toBeVisible();
    await expect(memberPage.getByLabel("Boire de l'eau")).toHaveValue("10");
    await expect(memberPage.locator(".today-row", { hasText: "Boire de l'eau" }).getByText("Vert")).toBeVisible();

    await page.getByRole("link", { name: "Groupe", exact: true }).click();
    await page.getByRole("link", { name: "Membre Score" }).click();
    await page.getByRole("tab", { name: "Bilan" }).click();
    await expect(page.getByRole("tab", { name: "Bilan" })).toHaveAttribute("aria-selected", "true");
    await page.waitForTimeout(4000);
    await expect(page.getByRole("tab", { name: "Bilan" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("100 / 100")).toBeVisible();
    await expect(page.getByText("1 jour")).toBeVisible();
    await expect(page.getByText("Boire de l'eau")).toBeVisible();
    await expect(page.getByText("10 verres")).toBeVisible();
    await expect(page.getByText("Vert")).toBeVisible();

    await memberContext.close();
  });

  test("keeps the chosen member tab after the session refresh", async ({ page, browser }) => {
    test.setTimeout(60000);
    await registerCoach(page, "Coach Onglet", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Onglet", uniquePhone());

    await memberPage.getByRole("link", { name: "Habitudes", exact: true }).click();
    await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Boire de l'eau");
    await memberPage.getByRole("button", { name: "Santé" }).click();
    await memberPage.getByRole("button", { name: "Une quantité" }).click();
    await memberPage.getByLabel("Combien ?").fill("10");
    await memberPage.getByLabel("Unité").fill("verres");
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

    await page.getByRole("link", { name: "Groupe", exact: true }).click();
    await page.getByRole("link", { name: "Membre Onglet" }).click();
    await expect(page.getByRole("tab", { name: "En attente" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Bilan" }).click();
    await expect(page.getByRole("tab", { name: "Bilan" })).toHaveAttribute("aria-selected", "true");
    await page.waitForTimeout(4000);
    await expect(page.getByRole("tab", { name: "Bilan" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Toutes" }).click();
    await page.waitForTimeout(4000);
    await expect(page.getByRole("tab", { name: "Toutes" })).toHaveAttribute("aria-selected", "true");

    await memberContext.close();
  });
});
