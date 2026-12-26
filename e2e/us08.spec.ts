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

test.describe("US08 tracker", () => {
  test("U08-E1 shows names and badges at 320 px without horizontal page scroll", async ({ page, browser }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 320, height: 740 });
    await registerCoach(page, "Coach Suivi", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Suivi", uniquePhone());

    await memberPage.getByRole("link", { name: "Habitudes", exact: true }).click();
    await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Boire de l'eau");
    await memberPage.getByRole("button", { name: "Santé" }).click();
    await memberPage.getByRole("button", { name: "Une quantité" }).click();
    await memberPage.getByLabel("Combien ?").fill("10");
    await memberPage.getByLabel("Unité").fill("verres");
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

    await page.getByRole("link", { name: "Groupe", exact: true }).click();
    await page.getByRole("link", { name: "Membre Suivi" }).click();
    await page.getByRole("tab", { name: "En attente" }).click();
    await page.getByRole("button", { name: "Valider" }).click();
    await expect(page.getByText("Aucune habitude en attente de validation.")).toBeVisible();

    await memberPage.setViewportSize({ width: 320, height: 740 });
    await memberPage.getByRole("link", { name: "Accueil" }).click();
    await memberPage.getByLabel("Boire de l'eau").fill("10");
    await memberPage.getByLabel("Boire de l'eau").blur();
    await memberPage.getByRole("button", { name: "Envoyer le bilan" }).click();
    await memberPage.getByRole("button", { name: "Confirmer l'envoi" }).click();
    await expect(memberPage.locator(".submit-done")).toHaveText("Bilan envoyé");

    await expect(memberPage.getByRole("heading", { name: "Suivi de la semaine" })).toHaveCount(0);
    await expect(memberPage.getByRole("button", { name: "Semaine précédente" })).toHaveCount(0);
    const memberTracker = await memberPage.request.get("/api/tracker");
    expect(memberTracker.status()).toBe(403);
    const memberOverflow = await memberPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(memberOverflow).toBe(false);

    await page.setViewportSize({ width: 320, height: 740 });
    await page.getByRole("link", { name: "Accueil" }).click();
    await expect(page.getByRole("heading", { name: "Suivi de la semaine" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Membre Suivi" })).toBeVisible();
    await expect(page.locator(".tracker-dot-on_time")).toBeVisible();
    await expect(page.getByRole("button", { name: "Semaine précédente" })).toBeDisabled();
    const coachOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(coachOverflow).toBe(false);

    await page.getByRole("link", { name: "Membre Suivi" }).click();
    await page.getByRole("tab", { name: "Bilan" }).click();
    await expect(page.getByRole("button", { name: /À temps/ })).toBeVisible();
    await expect(page.getByText("100 / 100")).toBeVisible();

    await memberContext.close();
  });
});
