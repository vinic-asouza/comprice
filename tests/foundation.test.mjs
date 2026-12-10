import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

test("os scripts da fundação existem na raiz", () => {
  const pkg = readJson("package.json");
  for (const name of ["dev", "build", "lint", "test", "emulators", "emulators:exec", "sdk", "worker"]) {
    assert.equal(typeof pkg.scripts[name], "string", name);
  }
  assert.equal(pkg.private, true);
});

test("os emuladores locais de auth e sql connect estão configurados", () => {
  const firebase = readJson("firebase.json");
  const rc = readJson(".firebaserc");
  assert.ok(firebase.emulators.auth.port);
  assert.ok(firebase.emulators.dataconnect.port);
  assert.equal(rc.projects.default, "demo-comprice");
});

test("o schema inicial é de usuários e famílias", () => {
  const schema = readFileSync("dataconnect/schema/schema.gql", "utf8");
  assert.match(schema, /name: "users"/);
  assert.match(schema, /name: "families"/);
  assert.match(schema, /name: "family_members"/);
  assert.match(schema, /name: "family_location_settings"/);
  assert.equal(schema.includes("FoundationMarker"), false);
});

test("segredo e dados do emulador ficam fora do git", () => {
  const ignore = readFileSync(".gitignore", "utf8");
  assert.match(ignore, /^\.env$/m);
  assert.match(ignore, /^\.dataconnect\/$/m);
  assert.match(ignore, /test-credentials\.mdc/);
});
