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

async function openHabits(memberPage: import("@playwright/test").Page) {
  await memberPage.getByRole("link", { name: "Habitudes", exact: true }).click();
  await expect(memberPage.getByRole("heading", { name: "Mes habitudes" })).toBeVisible();
}

async function startNewHabit(memberPage: import("@playwright/test").Page) {
  await memberPage.getByRole("button", { name: "Nouvelle habitude" }).click();
  await expect(memberPage.getByLabel("Que voulez-vous suivre ?")).toBeVisible();
}

test.describe("US03 propose habits", () => {
  test("U03-E1 lets the member propose one habit of each type as pending", async ({ page, browser }) => {
    await registerCoach(page, "Coach Habitudes", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Habitudes", uniquePhone());

    await openHabits(memberPage);
    await startNewHabit(memberPage);

    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Boire de l'eau");
    await memberPage.getByRole("button", { name: "Santé" }).click();
    await memberPage.getByRole("button", { name: "Une quantité" }).click();
    await memberPage.getByLabel("Combien ?").fill("1");
    await memberPage.getByLabel("Unité").fill("litre");
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();
    await expect(memberPage.locator(".habit-name", { hasText: "Boire de l'eau" })).toBeVisible();

    await startNewHabit(memberPage);
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Coucher");
    await memberPage.getByRole("button", { name: "Une heure" }).click();
    await memberPage.getByLabel("Heure visée").fill("23:00");
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();
    await expect(memberPage.locator(".habit-name", { hasText: "Coucher" })).toBeVisible();

    await startNewHabit(memberPage);
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Prière");
    await memberPage.getByRole("button", { name: "Foi" }).click();
    await memberPage.getByRole("button", { name: "Oui ou non" }).click();
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();
    await expect(memberPage.locator(".habit-name", { hasText: "Prière" })).toBeVisible();

    await expect(memberPage.locator(".habit-meta", { hasText: "en attente" })).toHaveCount(3);
    await memberContext.close();
  });

  test("U03-E2 lets the member choose weekdays for a school habit", async ({ page, browser }) => {
    await registerCoach(page, "Coach École", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre École", uniquePhone());

    await openHabits(memberPage);
    await startNewHabit(memberPage);
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("Laisser les enfants à l'école");
    await memberPage.getByRole("button", { name: "Famille" }).click();
    await memberPage.getByRole("button", { name: "Oui ou non" }).click();
    await memberPage.getByRole("button", { name: "Certains jours" }).click();
    await expect(memberPage.getByRole("button", { name: "Lundi" })).toHaveAttribute("aria-pressed", "true");
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

    await expect(memberPage.locator(".habit-name", { hasText: "Laisser les enfants à l'école" })).toBeVisible();
    await expect(memberPage.locator(".habit-meta", { hasText: "Lun Mar Mer Jeu Ven" })).toBeVisible();
    await memberContext.close();
  });

  test("U03-E3 logs out from the profile section", async ({ page, browser }) => {
    await registerCoach(page, "Coach Profil", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Profil", uniquePhone());

    await memberPage.getByRole("link", { name: "Profil" }).click();
    await expect(memberPage.getByRole("heading", { name: "Profil" })).toBeVisible();
    const [logoutResponse] = await Promise.all([
      memberPage.waitForResponse((response) => response.url().includes("/api/auth/logout")),
      memberPage.getByRole("button", { name: "Déconnexion" }).click(),
    ]);
    expect(logoutResponse.status()).toBe(204);
    await expect(memberPage.getByRole("heading", { name: "Connexion" })).toBeVisible();
    expect((await memberPage.request.get("/api/auth/me")).status()).toBe(401);
    await memberContext.close();
  });

  test("U03-X1 displays a script name as text", async ({ page, browser }) => {
    await registerCoach(page, "Coach Script", uniquePhone(), "123456");
    const { memberContext, memberPage } = await inviteMember(page, browser, "Membre Script", uniquePhone());

    await openHabits(memberPage);
    await startNewHabit(memberPage);
    await memberPage.getByLabel("Que voulez-vous suivre ?").fill("<script>alert(1)</script>");
    await memberPage.getByRole("button", { name: "Oui ou non" }).click();
    await memberPage.getByRole("button", { name: "Proposer au coach" }).click();

    await expect(memberPage.getByText("<script>alert(1)</script>")).toBeVisible();
    const html = await memberPage.locator(".habit-name").innerHTML();
    expect(html).toContain("&lt;script&gt;");
    await memberContext.close();
  });
});
