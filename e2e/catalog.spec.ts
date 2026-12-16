import { expect, test } from "@playwright/test";

test("busca um produto e abre o detalhe com a equivalência", async ({ page }) => {
  const stamp = Date.now();
  const email = `catalogo-${stamp}@example.com`;
  const brand = `Marca ${stamp}`;
  const category = `Categoria ${stamp}`;
  const rice = `Arroz 5 kg ${stamp}`;
  const riceSmall = `Arroz 1 kg ${stamp}`;

  await page.goto("/");
  await page.getByRole("button", { name: "Criar conta" }).first().click();
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("senha123");
  await page.getByRole("button", { name: "Criar conta" }).last().click();
  await expect(page.getByRole("heading", { name: "Você entrou" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Catálogo" })).toBeVisible();

  await page.getByLabel("Nova marca").fill(brand);
  await page.getByRole("button", { name: "Salvar marca" }).click();
  await expect(page.getByRole("combobox", { name: "Marca", exact: true })).toContainText(brand);

  await page.getByLabel("Nova categoria").fill(category);
  await page.getByRole("button", { name: "Salvar categoria" }).click();
  await expect(page.getByRole("combobox", { name: "Categoria", exact: true })).toContainText(category);

  async function saveProduct(name: string, quantity: string) {
    await page.getByLabel("Nome do produto").fill(name);
    await page.getByRole("combobox", { name: "Marca", exact: true }).selectOption({ label: brand });
    await page.getByRole("combobox", { name: "Categoria", exact: true }).selectOption({ label: category });
    await page.getByLabel("Quantidade da embalagem").fill(quantity);
    await page.getByRole("combobox", { name: "Unidade", exact: true }).selectOption("kg");
    await page.getByLabel("Preço de referência da embalagem").fill("27.50");
    await page.getByRole("button", { name: "Salvar produto" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }

  await saveProduct(rice, "5");
  await saveProduct(riceSmall, "1");

  await page.getByRole("combobox", { name: "Produto", exact: true }).selectOption({ label: rice });
  await page.getByRole("combobox", { name: "Produto relacionado", exact: true }).selectOption({ label: riceSmall });
  await page.getByRole("combobox", { name: "Tipo da relação", exact: true }).selectOption("EQUIVALENT");
  await page.getByLabel("Proporção da embalagem").fill("5");
  await page.getByRole("button", { name: "Salvar relação" }).click();

  await page.getByLabel("Buscar produto").fill(rice);
  await page.getByRole("button", { name: "Buscar" }).click();
  await page.getByRole("button", { name: rice }).click();

  await expect(page.getByRole("heading", { name: rice })).toBeVisible();
  await expect(page.getByText(`Marca: ${brand}`)).toBeVisible();
  await expect(page.getByText(`Categoria: ${category}`)).toBeVisible();
  await expect(page.getByText(`${riceSmall} · Equivalente · proporção 5`)).toBeVisible();
  await expect(page.getByText("Esse preço só normaliza a embalagem. Não é preço de supermercado.")).toBeVisible();
});
