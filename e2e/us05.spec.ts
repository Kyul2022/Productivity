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

  await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
  await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Se coucher");
  await memberPage.getByRole("button", { name: "Santé" }).click();
  await memberPage.getByRole("button", { name: "Une heure" }).click();
  await memberPage.getByLabel("Heure visée").fill("23:00");
  await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

  await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
  await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Laisser les enfants à l'école");
  await memberPage.getByRole("button", { name: "Famille" }).click();
  await memberPage.getByRole("button", { name: "Oui ou non" }).click();
  await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

  await coachPage.getByRole("link", { name: "Groupe" }).click();
  await coachPage.getByRole("link", { name: memberName }).click();
  await coachPage.getByRole("tab", { name: "En attente" }).click();
  await expect(coachPage.getByRole("button", { name: "Valider" })).toHaveCount(3);
  for (let remaining = 3; remaining > 0; remaining -= 1) {
    await coachPage.getByRole("button", { name: "Valider" }).first().click();
    await expect(coachPage.getByRole("button", { name: "Valider" })).toHaveCount(remaining - 1);
  }
  await expect(coachPage.getByText("Aucune habitude en attente de validation.")).toBeVisible();
}

test.describe("US05 daily entry", () => {
  test("U05-E1 lets the member fill the three habit types and see colors", async ({ page, browser }) => {
    await registerCoach(page, "Coach Saisie", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Saisie", uniquePhone());
    await proposeAndValidate(page, memberPage, "Membre Saisie");

    await memberPage.getByRole("link", { name: "Accueil" }).click();
    await expect(memberPage.getByRole("heading", { name: "Bonjour Membre Saisie" })).toBeVisible();
    await memberPage.getByLabel("Boire de l'eau").fill("4");
    await memberPage.getByLabel("Boire de l'eau").blur();
    await expect(memberPage.locator(".today-row", { hasText: "Boire de l'eau" }).getByText("Orange")).toBeVisible();

    await memberPage.getByLabel("Se coucher").fill("23:00");
    await expect(memberPage.locator(".today-row", { hasText: "Se coucher" }).getByText("Vert")).toBeVisible();

    await memberPage.getByRole("button", { name: "Oui : Laisser les enfants à l'école" }).click();
    await expect(
      memberPage.locator(".today-row", { hasText: "Laisser les enfants à l'école" }).getByText("Vert"),
    ).toBeVisible();
    await memberContext.close();
  });

  test("U05-E2 keeps the draft after reload", async ({ page, browser }) => {
    await registerCoach(page, "Coach Brouillon", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Brouillon", uniquePhone());
    await proposeAndValidate(page, memberPage, "Membre Brouillon");

    await memberPage.getByRole("link", { name: "Accueil" }).click();
    await memberPage.getByLabel("Boire de l'eau").fill("4");
    await memberPage.getByLabel("Boire de l'eau").blur();
    await expect(memberPage.locator(".today-row", { hasText: "Boire de l'eau" }).getByText("Orange")).toBeVisible();

    await memberPage.reload();
    await expect(memberPage.getByLabel("Boire de l'eau")).toHaveValue("4");
    await expect(memberPage.locator(".today-row", { hasText: "Boire de l'eau" }).getByText("Orange")).toBeVisible();
    await memberContext.close();
  });
});
