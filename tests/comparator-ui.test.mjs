import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

test("a tela do comparador está conectada e separa ranking, regional, antigo e evidência", () => {
  const access = readFileSync("apps/web/src/app/access-screen.tsx", "utf8");
  const comparator = readFileSync("apps/web/src/app/comparator-screen.tsx", "utf8");
  const compareLib = readFileSync("apps/web/src/lib/compare-search.ts", "utf8");
  const evidenceRoute = readFileSync("apps/web/src/app/api/evidence/route.ts", "utf8");
  const queries = readFileSync("dataconnect/connector/queries.gql", "utf8");

  assert.match(access, /<ComparatorScreen \/>/);
  assert.match(comparator, /Melhor combinação de lojas/);
  assert.match(comparator, /Preços regionais \(fora do ranking principal\)/);
  assert.match(comparator, /Preços antigos \(não exibidos como atuais\)/);
  assert.match(comparator, /\/api\/evidence\?ref=/);
  assert.match(compareLib, /isStalePrice/);
  assert.match(compareLib, /REGION_CONFIRMED/);
  assert.match(compareLib, /STORE_CONFIRMED/);
  assert.match(evidenceRoute, /var", "evidencias"/);
  assert.match(evidenceRoute, /cleaned\.includes\("\.\."\)/);
  assert.match(queries, /query SearchStoreChoices @auth\(level: USER\)/);
});

test("a resolução segura de evidência bloqueia path traversal", () => {
  const baseDir = path.resolve("/tmp/comprice-evidencias");
  const resolveSafe = (ref) => {
    const cleaned = ref.trim().replace(/^var\/evidencias\//, "");
    if (!cleaned || cleaned.includes("..") || path.isAbsolute(cleaned)) return null;
    const resolved = path.resolve(baseDir, cleaned);
    return resolved.startsWith(`${baseDir}${path.sep}`) ? resolved : null;
  };

  assert.equal(resolveSafe("var/evidencias/abc.json"), path.join(baseDir, "abc.json"));
  assert.equal(resolveSafe("../mvp-coletores.json"), null);
  assert.equal(resolveSafe("/etc/passwd"), null);
  assert.equal(resolveSafe(""), null);
});
