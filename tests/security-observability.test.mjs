import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { logStructuredEvent, sanitizeLogData } from "../workers/collectors/src/core/local-logger.js";

test("o logger local registra searchId e executionId em NDJSON e mascara segredos", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "comprice-log-"));
  const filePath = path.join(dir, "collectors.ndjson");
  try {
    const clean = sanitizeLogData({
      searchId: "s-1",
      token: "segredo-abc",
      nested: { authorization: "Bearer 123", password: "pw", safe: "ok" },
    });
    assert.equal(clean.token, "[REDACTED]");
    assert.equal(clean.nested.authorization, "[REDACTED]");
    assert.equal(clean.nested.password, "[REDACTED]");
    assert.equal(clean.nested.safe, "ok");

    logStructuredEvent(
      "collector.failed",
      {
        level: "error",
        searchId: "search-123",
        executionId: "exec-456",
        collectorKey: "example-fail",
        failureReason: "falha simulada",
        apiKey: "nao-vazar",
      },
      { filePath },
    );

    const lines = readFileSync(filePath, "utf8").trim().split("\n");
    assert.equal(lines.length, 1);
    const parsed = JSON.parse(lines[0]);
    assert.equal(parsed.searchId, "search-123");
    assert.equal(parsed.executionId, "exec-456");
    assert.equal(parsed.failureReason, "falha simulada");
    assert.equal(parsed.apiKey, "[REDACTED]");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("as operações sensíveis exigem associação à família ou systemAdmin e nenhuma query de família é pública", () => {
  const queries = readFileSync("dataconnect/connector/queries.gql", "utf8");
  const mutations = readFileSync("dataconnect/connector/mutations.gql", "utf8");

  assert.equal(queries.includes("@auth(level: PUBLIC)"), false);
  assert.equal(mutations.includes("@auth(level: PUBLIC)"), false);

  for (const adminQuery of [
    "ListSupermarkets",
    "SupermarketDetail",
    "ListCollectorExecutions",
    "ListCollectorExecutionsBySearch",
    "CollectorExecutionDetail",
  ]) {
    const block = queries.match(new RegExp(`query ${adminQuery}[\\s\\S]*?\\n\\}`))?.[0] ?? "";
    assert.match(block, /systemAdmin: \{ eq: true \}/, `${adminQuery} deve exigir systemAdmin`);
  }

  for (const familyQuery of [
    "ListFamilyPriceSearches",
    "GetPriceSearchDetail",
    "ListFamilyPriceHistory",
  ]) {
    const block = queries.match(new RegExp(`query ${familyQuery}[\\s\\S]*?\\n\\}`))?.[0] ?? "";
    assert.match(block, /familyMembers\(/, `${familyQuery} deve verificar familyMembers`);
  }
});

test("a tela administrativa de observabilidade está conectada e restrita a systemAdmin", () => {
  const access = readFileSync("apps/web/src/app/access-screen.tsx", "utf8");
  const adminScreen = readFileSync("apps/web/src/app/admin-observability-screen.tsx", "utf8");
  assert.match(access, /<AdminObservabilityScreen \/>/);
  assert.match(adminScreen, /CurrentSystemAdmin/);
  assert.match(adminScreen, /ListCollectorExecutionsBySearch/);
  assert.match(adminScreen, /CollectorExecutionDetail/);
  assert.match(adminScreen, /\/api\/evidence\?ref=/);
});

test("segredos, logs locais, evidências e mapa local ficam fora do Git", () => {
  const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n");
  for (const file of tracked) {
    assert.equal(file.startsWith("var/"), false, `arquivo local rastreado no Git: ${file}`);
    assert.equal(/(^|\/)\.env($|\.)/.test(file) && !file.endsWith(".example"), false, `env rastreado: ${file}`);
    assert.equal(/\.(pem|key)$/i.test(file), false, `chave privada rastreada: ${file}`);
    assert.equal(file.endsWith("test-credentials.mdc"), false, `credencial de teste rastreada: ${file}`);
  }
});
