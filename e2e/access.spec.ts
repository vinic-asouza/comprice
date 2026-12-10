import { expect, test } from "@playwright/test";

const email = `tela-${Date.now()}@example.com`;
const password = "senha123";

test("cria conta, sai, entra de novo e pede recuperação", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();

  await page.getByRole("button", { name: "Entrar" }).last().click();
  await expect(page.getByText("Informe o e-mail e a senha.")).toBeVisible();

  await page.getByRole("button", { name: "Criar conta" }).first().click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Criar conta" }).last().click();
  await expect(page.getByRole("heading", { name: "Você entrou" })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();

  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).last().click();
  await expect(page.getByRole("heading", { name: "Você entrou" })).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await page.getByRole("button", { name: "Recuperar senha" }).click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Recuperar senha" }).last().click();
  await expect(page.getByText("Pedido de recuperação enviado ao emulador.")).toBeVisible();
});
