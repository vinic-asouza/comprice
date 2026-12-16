import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test("administrador cadastra filial e fonte, e a conta comum não vê a administração", async ({ browser }) => {
  test.setTimeout(90_000);
  const stamp = Date.now();
  const adminEmail = `sistema-${stamp}@example.com`;
  const memberEmail = `familia-${stamp}@example.com`;
  const password = "senha123";
  const network = `Rede local ${stamp}`;
  const store = `Filial local ${stamp}`;

  const adminContext = await browser.newContext();
  const memberContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  const memberPage = await memberContext.newPage();

  async function createAccount(page: typeof adminPage, email: string) {
    await page.goto("/");
    await page.getByRole("button", { name: "Criar conta" }).first().click();
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(password);
    await page.getByRole("button", { name: "Criar conta" }).last().click();
    await expect(page.getByRole("heading", { name: "Você entrou" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Catálogo" })).toBeVisible();
  }

  await createAccount(memberPage, memberEmail);
  await memberPage.getByLabel("Nome da família").fill("Família local");
  await memberPage.getByRole("button", { name: "Criar família" }).click();
  await expect(memberPage.getByRole("heading", { name: "Família local" })).toBeVisible();
  await expect(memberPage.getByText("Administrador", { exact: true })).toBeVisible();
  await expect(memberPage.getByRole("heading", { name: "Supermercados" })).toHaveCount(0);

  await createAccount(adminPage, adminEmail);
  await expect(adminPage.getByRole("heading", { name: "Supermercados" })).toHaveCount(0);
  await adminPage.getByRole("button", { name: "Sair" }).click();
  await expect(adminPage.getByRole("heading", { name: "Entrar" })).toBeVisible();
  execFileSync("node", ["scripts/grant-system-admin.mjs", adminEmail, password], { cwd: process.cwd() });
  await adminPage.getByLabel("E-mail").fill(adminEmail);
  await adminPage.getByLabel("Senha").fill(password);
  await adminPage.getByRole("button", { name: "Entrar" }).last().click();
  await expect(adminPage.getByRole("heading", { name: "Você entrou" })).toBeVisible();
  await expect(adminPage.getByRole("heading", { name: "Supermercados" })).toBeVisible({ timeout: 20_000 });

  await adminPage.getByRole("button", { name: "Salvar rede" }).click();
  await expect(adminPage.getByText("Informe o nome da rede.")).toBeVisible();

  await adminPage.getByLabel("Nome da rede").fill(network);
  await adminPage.getByRole("button", { name: "Salvar rede" }).click();
  await expect(adminPage.getByRole("heading", { name: network })).toBeVisible();

  await adminPage.getByLabel("Nome da filial").fill(store);
  await adminPage.getByLabel("CEP da filial").fill("17500-000");
  await adminPage.getByRole("button", { name: "Salvar filial" }).click();
  await expect(adminPage.getByRole("heading", { name: store })).toBeVisible();

  await adminPage.getByLabel("URL da fonte").fill("https://example.com/precos");
  await adminPage.getByRole("button", { name: "Salvar fonte" }).click();
  await expect(adminPage.getByText("https://example.com/precos · PENDING_VALIDATION")).toBeVisible();
  await expect(adminPage.getByText("Fonte gravada em PENDING_VALIDATION. Cadastrar a URL não ativa o coletor.")).toBeVisible();
  await expect(adminPage.getByRole("combobox", { name: "Novo estado da fonte" }).locator("option", { hasText: /^ACTIVE$/ })).toHaveCount(0);

  await adminPage.getByRole("combobox", { name: "Novo estado da fonte" }).selectOption("DISCOVERING");
  await expect(adminPage.getByText("https://example.com/precos · DISCOVERING")).toBeVisible();

  await adminContext.close();
  await memberContext.close();
});
