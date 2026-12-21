import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  classifyResultBucket,
  compareSearchResults,
  packagesForItem,
} from "../workers/collectors/src/core/comparison-engine.js";

const items = [
  { id: "item-arroz", productId: "prod-arroz", productName: "Arroz 5kg", quantity: 5000, packageQuantity: 5000 },
  { id: "item-feijao", productId: "prod-feijao", productName: "Feijão 1kg", quantity: 2500, packageQuantity: 1000 },
];

test("o schema da pesquisa tem busca, filiais, validações e resultados com decimal", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  const queries = readFileSync("dataconnect/connector/queries.gql", "utf8");
  const mutations = readFileSync("dataconnect/connector/mutations.gql", "utf8");
  for (const table of [
    "price_searches",
    "price_search_stores",
    "location_validations",
    "price_search_results",
  ]) {
    assert.match(schema, new RegExp(`name: "${table}"`));
  }
  assert.match(schema, /clubPrice: Float @col\(dataType: "numeric\(14,4\)"\)/);
  assert.match(queries, /query ListFamilyPriceSearches/);
  assert.match(queries, /query GetPriceSearchDetail/);
  assert.match(mutations, /mutation CreatePriceSearch/);
  assert.match(mutations, /mutation AddPriceSearchStore/);
});

test("só STORE_CONFIRMED presencial com origem e evidência entra no ranking principal", () => {
  assert.equal(
    classifyResultBucket({
      originUrl: "https://loja.example.invalid/p",
      evidenceRef: "var/evidencias/1.json",
      modality: "IN_STORE",
      classification: "STORE_CONFIRMED",
    }),
    "principal",
  );
  assert.equal(
    classifyResultBucket({
      originUrl: "https://loja.example.invalid/p",
      evidenceRef: "var/evidencias/2.json",
      modality: "IN_STORE",
      classification: "REGION_CONFIRMED",
    }),
    "regional",
  );
  assert.equal(
    classifyResultBucket({
      originUrl: "https://loja.example.invalid/p",
      evidenceRef: "var/evidencias/3.json",
      modality: "DELIVERY",
      classification: "STORE_CONFIRMED",
    }),
    "excluded",
  );
  assert.equal(
    classifyResultBucket({
      originUrl: "",
      evidenceRef: "var/evidencias/4.json",
      modality: "IN_STORE",
      classification: "STORE_CONFIRMED",
    }),
    "excluded",
  );
});

test("embalagens inteiras respeitam quantidade desejada e quantidade mínima", () => {
  assert.equal(packagesForItem(2500, 1000, 1), 3);
  assert.equal(packagesForItem(1000, 1000, 3), 3);
});

test("compara por produto, por supermercado, separa clube e sugere melhor combinação", () => {
  const comparison = compareSearchResults({
    items,
    results: [
      {
        id: "r1",
        listItemId: "item-arroz",
        productId: "prod-arroz",
        supermarketId: "sup-a",
        supermarketName: "Rede A",
        storeId: "store-a",
        storeName: "Filial A",
        originUrl: "https://a.example.invalid/arroz",
        evidenceRef: "var/evidencias/a1.json",
        modality: "IN_STORE",
        classification: "STORE_CONFIRMED",
        packagePrice: "22.00",
        packageQuantity: "5000",
        clubPrice: "19.90",
        clubCondition: "Clube A",
      },
      {
        id: "r2",
        listItemId: "item-feijao",
        productId: "prod-feijao",
        supermarketId: "sup-a",
        supermarketName: "Rede A",
        storeId: "store-a",
        storeName: "Filial A",
        originUrl: "https://a.example.invalid/feijao",
        evidenceRef: "var/evidencias/a2.json",
        modality: "IN_STORE",
        classification: "STORE_CONFIRMED",
        packagePrice: "8.00",
        packageQuantity: "1000",
      },
      {
        id: "r3",
        listItemId: "item-arroz",
        productId: "prod-arroz",
        supermarketId: "sup-b",
        supermarketName: "Rede B",
        storeId: "store-b",
        storeName: "Filial B",
        originUrl: "https://b.example.invalid/arroz",
        evidenceRef: "var/evidencias/b1.json",
        modality: "IN_STORE",
        classification: "STORE_CONFIRMED",
        packagePrice: "25.00",
        packageQuantity: "5000",
      },
      {
        id: "r4",
        listItemId: "item-feijao",
        productId: "prod-feijao",
        supermarketId: "sup-b",
        supermarketName: "Rede B",
        storeId: "store-b",
        storeName: "Filial B",
        originUrl: "https://b.example.invalid/feijao",
        evidenceRef: "var/evidencias/b2.json",
        modality: "IN_STORE",
        classification: "STORE_CONFIRMED",
        packagePrice: "7.00",
        packageQuantity: "1000",
      },
      {
        id: "r5-delivery",
        listItemId: "item-arroz",
        productId: "prod-arroz",
        supermarketId: "sup-c",
        supermarketName: "Rede C",
        storeId: "store-c",
        storeName: "Filial C",
        originUrl: "https://c.example.invalid/arroz",
        evidenceRef: "var/evidencias/c1.json",
        modality: "DELIVERY",
        classification: "STORE_CONFIRMED",
        packagePrice: "15.00",
        packageQuantity: "5000",
      },
      {
        id: "r6-regional",
        listItemId: "item-arroz",
        productId: "prod-arroz",
        supermarketId: "sup-d",
        supermarketName: "Rede D",
        storeId: "store-d",
        storeName: "Filial D",
        originUrl: "https://d.example.invalid/arroz",
        evidenceRef: "var/evidencias/d1.json",
        modality: "IN_STORE",
        classification: "REGION_CONFIRMED",
        packagePrice: "18.00",
        packageQuantity: "5000",
      },
    ],
  });

  // Arroz: Rede A 22.00 vence Rede B 25.00 (delivery 15.00 e regional 18.00 ficam fora do principal)
  assert.equal(comparison.byProduct[0].bestOffer.storeId, "store-a");
  assert.equal(comparison.byProduct[0].bestOffer.totalCost, "22.00");
  assert.equal(comparison.byProduct[0].bestOffer.clubPrice, "19.90");
  assert.equal(comparison.byProduct[0].regionalOffers.length, 1);

  // Feijão: 2500g em pacotes de 1000g -> 3 pacotes. Rede B 21.00 vence Rede A 24.00
  assert.equal(comparison.byProduct[1].bestOffer.storeId, "store-b");
  assert.equal(comparison.byProduct[1].bestOffer.packagesNeeded, 3);
  assert.equal(comparison.byProduct[1].bestOffer.totalCost, "21.00");

  // Por supermercado: Rede A e Rede B empatam em 46.00 (22+24 vs 25+21)
  assert.equal(comparison.byStore.length, 2);
  assert.equal(comparison.byStore[0].totalCost, "46.00");

  // Melhor combinação: Arroz na A (22.00) + Feijão na B (21.00) = 43.00 (economia de 3.00)
  assert.equal(comparison.bestCombination.storeCount, 2);
  assert.equal(comparison.bestCombination.totalCost, "43.00");
  assert.equal(comparison.bestCombination.savingsVsBestSingle, "3.00");
  assert.equal(comparison.excludedCount, 1);
});
