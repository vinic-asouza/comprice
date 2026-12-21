import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  classifyPriceFreshness,
  filterHistoryByWindow,
  HISTORY_WINDOWS_DAYS,
  historyWindowSince,
} from "../workers/collectors/src/core/price-history.js";

test("o schema do histórico usa tabela separada price_history com decimal e freshness", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  const queries = readFileSync("dataconnect/connector/queries.gql", "utf8");
  const mutations = readFileSync("dataconnect/connector/mutations.gql", "utf8");

  assert.match(schema, /enum PriceFreshness/);
  assert.match(schema, /name: "price_history"/);
  assert.match(schema, /freshness: PriceFreshness!/);
  assert.match(queries, /query ListFamilyPriceHistory\(\$familyId: UUID!, \$since: Timestamp!\)/);
  assert.match(mutations, /mutation RecordPriceHistory/);
});

test("as janelas de histórico aceitam 7, 30, 60 e 90 dias e rejeitam outras", () => {
  assert.deepEqual(HISTORY_WINDOWS_DAYS, [7, 30, 60, 90]);
  const now = Date.parse("2026-12-21T12:00:00.000Z");
  assert.equal(historyWindowSince(7, now), "2026-12-14T12:00:00.000Z");
  assert.equal(historyWindowSince(90, now), "2026-09-22T12:00:00.000Z");
  assert.throws(() => historyWindowSince(15, now), /período inválido/);
});

test("filtra por período e distingue preço atual de preço histórico", () => {
  const now = Date.parse("2026-12-21T12:00:00.000Z");
  const entries = [
    { id: "h-1d", packagePrice: "10.00", collectedAt: "2026-12-20T12:00:00.000Z" },
    { id: "h-10d", packagePrice: "9.50", collectedAt: "2026-12-11T12:00:00.000Z" },
    { id: "h-45d", packagePrice: "9.00", collectedAt: "2026-11-06T12:00:00.000Z" },
    { id: "h-75d", packagePrice: "8.50", collectedAt: "2026-10-07T12:00:00.000Z" },
    { id: "h-120d", packagePrice: "8.00", collectedAt: "2026-08-23T12:00:00.000Z" },
  ];

  assert.equal(classifyPriceFreshness(entries[0].collectedAt, now), "CURRENT");
  assert.equal(classifyPriceFreshness(entries[1].collectedAt, now), "HISTORICAL");

  assert.deepEqual(
    filterHistoryByWindow(entries, 7, now).map((e) => [e.id, e.freshness]),
    [["h-1d", "CURRENT"]],
  );
  assert.deepEqual(
    filterHistoryByWindow(entries, 30, now).map((e) => [e.id, e.freshness]),
    [
      ["h-1d", "CURRENT"],
      ["h-10d", "HISTORICAL"],
    ],
  );
  assert.equal(filterHistoryByWindow(entries, 60, now).length, 3);
  assert.equal(filterHistoryByWindow(entries, 90, now).length, 4);
});
