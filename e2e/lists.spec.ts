import { expect, test } from "@playwright/test";

test("administrador monta a lista e o membro a vê", async ({ browser }) => {
  test.setTimeout(90_000);
  const stamp = Date.now();
  const adminEmail = `lista-admin-${stamp}@example.com`;
  const memberEmail = `lista-membro-${stamp}@example.com`;
  const password = "senha123";
  const brand = `Marca lista ${stamp}`;
  const category = `Categoria lista ${stamp}`;
  const rice = `Arroz lista ${stamp}`;
  const alternative = `Arroz alternativo ${stamp}`;
  const listName = `Lista ${stamp}`;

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
  }

  await createAccount(adminPage, adminEmail);
  await expect(adminPage.getByLabel("Nome da família")).toBeVisible();
  await adminPage.getByLabel("Nome da família").fill(`Família lista ${stamp}`);
  await adminPage.getByRole("button", { name: "Criar família" }).click();
  await expect(adminPage.getByRole("heading", { name: `Família lista ${stamp}` })).toBeVisible();

  await createAccount(memberPage, memberEmail);
  await expect(memberPage.getByLabel("Nome da família")).toBeVisible();
  await memberPage.getByRole("button", { name: "Sair" }).click();
  await expect(memberPage.getByRole("heading", { name: "Entrar" })).toBeVisible();

  await adminPage.getByLabel("Nova marca").fill(brand);
  await adminPage.getByRole("button", { name: "Salvar marca" }).click();
  await expect(adminPage.getByRole("combobox", { name: "Marca", exact: true })).toContainText(brand);
  await adminPage.getByLabel("Nova categoria").fill(category);
  await adminPage.getByRole("button", { name: "Salvar categoria" }).click();
  await expect(adminPage.getByRole("combobox", { name: "Categoria", exact: true })).toContainText(category);

  async function saveProduct(name: string) {
    await adminPage.getByLabel("Nome do produto").fill(name);
    await adminPage.getByRole("combobox", { name: "Marca", exact: true }).selectOption({ label: brand });
    await adminPage.getByRole("combobox", { name: "Categoria", exact: true }).selectOption({ label: category });
    await adminPage.getByLabel("Quantidade da embalagem").fill("5");
    await adminPage.getByRole("combobox", { name: "Unidade", exact: true }).selectOption("kg");
    await adminPage.getByLabel("Preço de referência da embalagem").fill("27.50");
    await adminPage.getByRole("button", { name: "Salvar produto" }).click();
    await expect(adminPage.getByRole("heading", { name })).toBeVisible();
  }

  await saveProduct(rice);
  await saveProduct(alternative);

  await adminPage.getByRole("button", { name: "Carregar listas" }).click();
  await adminPage.getByLabel("Nome da lista").fill(listName);
  await adminPage.getByRole("button", { name: "Criar lista" }).click();
  await expect(adminPage.getByRole("heading", { name: listName })).toBeVisible();

  await adminPage.getByRole("combobox", { name: "Produto da lista", exact: true }).selectOption({ label: rice });
  await adminPage.getByLabel("Quantidade", { exact: true }).fill("6");
  await adminPage.getByRole("combobox", { name: "Unidade da quantidade", exact: true }).selectOption("kg");
  await adminPage.getByRole("combobox", { name: "Marca preferida", exact: true }).selectOption({ label: brand });
  await adminPage.getByRole("button", { name: "Incluir produto" }).click();
  await expect(adminPage.getByText(`${rice} · 6000 na unidade base · 2 embalagens · custo-alvo 55,00 · ${brand}`)).toBeVisible();
  await adminPage.getByRole("combobox", { name: "Item da alternativa", exact: true }).selectOption({ label: rice });
  await adminPage.getByLabel("Nova quantidade", { exact: true }).fill("5");
  await adminPage.getByRole("combobox", { name: "Unidade da nova quantidade", exact: true }).selectOption("kg");
  await adminPage.getByRole("button", { name: "Atualizar quantidade" }).click();
  await expect(adminPage.getByText(`${rice} · 5000 na unidade base · 1 embalagem · custo-alvo 27,50 · ${brand}`)).toBeVisible();
  await adminPage.getByLabel("Nova quantidade", { exact: true }).fill("6");
  await adminPage.getByRole("button", { name: "Atualizar quantidade" }).click();
  await expect(adminPage.getByText(`${rice} · 6000 na unidade base · 2 embalagens · custo-alvo 55,00 · ${brand}`)).toBeVisible();

  await adminPage.getByRole("combobox", { name: "Item da alternativa", exact: true }).selectOption({ label: rice });
  await adminPage.getByRole("combobox", { name: "Produto alternativo", exact: true }).selectOption({ label: alternative });
  await adminPage.getByRole("button", { name: "Salvar alternativa" }).click();
  await expect(adminPage.getByText(`Alternativa: ${alternative}`)).toBeVisible();

  await adminPage.getByLabel("E-mail do membro").fill(memberEmail);
  await adminPage.getByRole("button", { name: "Convidar" }).click();
  await expect(adminPage.getByText(`${memberEmail} · Membro`)).toBeVisible();

  await memberPage.getByLabel("E-mail").fill(memberEmail);
  await memberPage.getByLabel("Senha").fill(password);
  await memberPage.getByRole("button", { name: "Entrar" }).last().click();
  await expect(memberPage.getByRole("heading", { name: `Família lista ${stamp}` })).toBeVisible();
  await memberPage.getByRole("button", { name: "Carregar listas" }).click();
  await memberPage.getByRole("button", { name: listName }).click();
  await expect(memberPage.getByRole("heading", { name: listName })).toBeVisible();
  await expect(memberPage.getByText(`${rice} · 6000 na unidade base · 2 embalagens · custo-alvo 55,00 · ${brand}`)).toBeVisible();
  await expect(memberPage.getByText(`Alternativa: ${alternative}`)).toBeVisible();

  await adminContext.close();
  await memberContext.close();
});
