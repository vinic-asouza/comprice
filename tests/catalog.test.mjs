import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { normalizePackage } from "../catalog/normalize-package.mjs";

test("a embalagem vira unidade base e o preço por unidade fica em decimal", () => {
  assert.deepEqual(normalizePackage({ quantity: 1, unit: "kg", packagePrice: 10 }), {
    dimension: "WEIGHT",
    packageQuantity: 1000,
    packagePrice: 10,
    unitPrice: 0.01,
  });
  assert.deepEqual(normalizePackage({ quantity: 2, unit: "l", packagePrice: 8 }), {
    dimension: "VOLUME",
    packageQuantity: 2000,
    packagePrice: 8,
    unitPrice: 0.004,
  });
  assert.deepEqual(normalizePackage({ quantity: 6, unit: "un", packagePrice: 12 }), {
    dimension: "COUNT",
    packageQuantity: 6,
    packagePrice: 12,
    unitPrice: 2,
  });
});

test("quantidade e unidade inválidas não normalizam", () => {
  assert.throws(() => normalizePackage({ quantity: 0, unit: "kg", packagePrice: 10 }), /quantidade/);
  assert.throws(() => normalizePackage({ quantity: 1, unit: "cx", packagePrice: 10 }), /unidade/);
  assert.throws(() => normalizePackage({ quantity: 1, unit: "kg", packagePrice: -1 }), /preço/);
});

test("o schema do catálogo não trata dois produtos como idênticos por padrão", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  const mutations = readFileSync("dataconnect/connector/mutations.gql", "utf8");
  for (const table of ["products", "brands", "categories", "product_equivalences", "product_units"]) {
    assert.match(schema, new RegExp(`name: "${table}"`));
  }
  assert.match(schema, /numeric\(14,4\)/);
  assert.match(schema, /numeric\(14,6\)/);
  assert.match(schema, /kind: EquivalenceKind!/);
  assert.equal(schema.includes("kind: EquivalenceKind! @default"), false);
  assert.match(mutations, /vars\.productId != vars\.relatedProductId/);
  assert.match(mutations, /unitPrice_expr: "vars\.packagePrice \/ vars\.packageQuantity"/);
  assert.equal(mutations.includes("price_search"), false);
});
