import { expect, test } from "@playwright/test";

test("administrador cria a família e convida um membro", async ({ browser }) => {
  const stamp = Date.now();
  const adminEmail = `admin-${stamp}@example.com`;
  const memberEmail = `membro-${stamp}@example.com`;
  const password = "senha123";

  const adminContext = await browser.newContext();
  const memberContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  const memberPage = await memberContext.newPage();

  async function createAccount(page: typeof adminPage, email: string) {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
    await page.getByRole("button", { name: "Criar conta" }).first().click();
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Criar conta" }).last().click();
    await expect(page.getByRole("heading", { name: "Você entrou" })).toBeVisible();
  }

  await createAccount(memberPage, memberEmail);
  await memberPage.getByRole("button", { name: "Sair" }).click();
  await expect(memberPage.getByRole("heading", { name: "Entrar" })).toBeVisible();

  await createAccount(adminPage, adminEmail);
  await adminPage.getByLabel("Nome da família").fill("Família local");
  await adminPage.getByRole("button", { name: "Criar família" }).click();
  await expect(adminPage.getByRole("heading", { name: "Família local" })).toBeVisible();
  await expect(adminPage.getByText("Administrador", { exact: true })).toBeVisible();

  await adminPage.getByLabel("E-mail do membro").fill(memberEmail);
  await adminPage.getByRole("button", { name: "Convidar" }).click();
  await expect(adminPage.getByText(`${memberEmail} · Membro`)).toBeVisible();

  await memberPage.getByLabel("E-mail").fill(memberEmail);
  await memberPage.getByLabel("Senha").fill(password);
  await memberPage.getByRole("button", { name: "Entrar" }).last().click();
  await expect(memberPage.getByRole("heading", { name: "Família local" })).toBeVisible();
  await expect(memberPage.getByText("Membro", { exact: true })).toBeVisible();
  await expect(memberPage.getByLabel("E-mail do membro")).toHaveCount(0);

  await adminContext.close();
  await memberContext.close();
});
