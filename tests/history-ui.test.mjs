import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("a tela de histórico filtra 7/30/60/90 dias e distingue preço atual de preço antigo", () => {
  const access = readFileSync("apps/web/src/app/access-screen.tsx", "utf8");
  const history = readFileSync("apps/web/src/app/history-screen.tsx", "utf8");
  const viewLib = readFileSync("apps/web/src/lib/price-history-view.ts", "utf8");

  assert.match(access, /<HistoryScreen \/>/);
  assert.match(viewLib, /HISTORY_PERIODS = \[7, 30, 60, 90\]/);
  assert.match(viewLib, /effectiveFreshness/);
  assert.match(history, /ListFamilyPriceHistory/);
  assert.match(history, /Preço atual/);
  assert.match(history, /Preço antigo \(histórico\)/);
  assert.match(history, /\/api\/evidence\?ref=/);
});
