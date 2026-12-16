import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("o schema separa rede, filial, fonte e configuração de localização", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  const mutations = readFileSync("dataconnect/connector/mutations.gql", "utf8");
  for (const table of [
    "supermarkets",
    "supermarket_stores",
    "supermarket_store_sources",
    "supermarket_location_configs",
  ]) {
    assert.match(schema, new RegExp(`name: "${table}"`));
  }
  for (const status of [
    "PENDING_VALIDATION",
    "DISCOVERING",
    "COLLECTOR_REQUIRED",
    "TESTING",
    "ACTIVE",
    "INACTIVE",
    "ERROR",
  ]) {
    assert.match(schema, new RegExp(status));
  }
  assert.match(schema, /status: IntegrationStatus! @default\(value: PENDING_VALIDATION\)/);
  assert.match(schema, /systemAdmin: Boolean! @default\(value: false\)/);
  assert.match(mutations, /status: PENDING_VALIDATION/);
  assert.match(mutations, /vars.status != 'ACTIVE'/);
  assert.match(mutations, /@auth\(level: NO_ACCESS\)/);
  assert.equal(mutations.includes("collector_executions"), false);
  assert.equal(schema.includes("collector_configs"), false);
});
