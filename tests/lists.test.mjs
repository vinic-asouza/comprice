import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { packagesNeeded, targetCost } from "../catalog/packages-needed.mjs";

test("a quantidade pedida sobe para embalagens inteiras", () => {
  assert.equal(packagesNeeded(6000, 5000), 2);
  assert.equal(packagesNeeded(5000, 5000), 1);
  assert.equal(targetCost(2, 27.5), 55);
});

test("o schema da lista fica na família e não guarda preço de loja", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  const queries = readFileSync("dataconnect/connector/queries.gql", "utf8");
  assert.match(schema, /name: "shopping_lists"/);
  assert.match(schema, /name: "shopping_list_items"/);
  assert.match(schema, /name: "shopping_list_item_alternatives"/);
  assert.match(schema, /targetCost: Float! @col\(dataType: "numeric\(14,4\)"\)/);
  assert.match(queries, /familyMembers_on_family: \{ exist:/);
  const listItemBlock = schema.match(/type ShoppingListItem[\s\S]*?\n\}/)?.[0] ?? "";
  assert.equal(listItemBlock.includes("supermarket"), false);
  assert.equal(listItemBlock.includes("store"), false);
});
