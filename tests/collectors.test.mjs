import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { classifyLocation, rankingBucket } from "../workers/collectors/src/core/location-validator.js";
import { normalizePrice } from "../workers/collectors/src/core/price-normalizer.js";

const store = {
  name: "Filial Centro",
  address: "Rua de teste, 1",
  city: "Marília",
  state: "SP",
};

test("filial e modalidade presencial confirmadas entram no ranking principal", () => {
  const classification = classifyLocation({
    modality: "IN_STORE",
    store,
    locationEvidence: {
      storeName: "Filial Centro",
      address: "Rua de teste, 1",
      city: "Marília",
      state: "SP",
    },
  });
  assert.equal(classification, "STORE_CONFIRMED");
  assert.equal(rankingBucket(classification), "principal");
});

test("cidade confirmada sem filial fica na seção regional", () => {
  const classification = classifyLocation({
    modality: "IN_STORE",
    store,
    locationEvidence: { city: "Marília", state: "SP" },
  });
  assert.equal(classification, "REGION_CONFIRMED");
  assert.equal(rankingBucket(classification), "regional");
});

test("CEP sozinho não prova a filial", () => {
  const classification = classifyLocation({
    modality: "IN_STORE",
    store,
    locationEvidence: { postalCode: "17500-000" },
  });
  assert.equal(classification, "UNVERIFIED");
  assert.equal(rankingBucket(classification), "fora");
});

test("delivery não vira STORE_CONFIRMED", () => {
  const classification = classifyLocation({
    modality: "DELIVERY",
    store,
    locationEvidence: {
      storeName: "Filial Centro",
      address: "Rua de teste, 1",
      city: "Marília",
      state: "SP",
    },
  });
  assert.equal(classification, "UNVERIFIED");
});

test("o preço normalizado preserva decimal da embalagem", () => {
  const price = normalizePrice({ packagePrice: "10.90", packageQuantity: "2" });
  assert.equal(price.packagePrice, "10.90");
  assert.equal(price.unitPrice, "5.450000");
});

test("o schema da coleta local tem configuração, execução, log e evidência", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  const mutations = readFileSync("dataconnect/connector/mutations.gql", "utf8");
  const queries = readFileSync("dataconnect/connector/queries.gql", "utf8");
  const ignore = readFileSync(".gitignore", "utf8");
  for (const table of [
    "collector_configs",
    "collector_executions",
    "collector_execution_logs",
    "collector_evidences",
  ]) {
    assert.match(schema, new RegExp(`name: "${table}"`));
  }
  for (const value of ["STORE_CONFIRMED", "REGION_CONFIRMED", "UNVERIFIED"]) {
    assert.match(schema, new RegExp(value));
  }
  assert.match(schema, /packagePrice: Float @col\(dataType: "numeric\(14,4\)"\)/);
  assert.match(mutations, /@auth\(level: NO_ACCESS\)/);
  assert.match(queries, /query ListCollectorExecutions/);
  assert.match(ignore, /var\/evidencias\//);
});
