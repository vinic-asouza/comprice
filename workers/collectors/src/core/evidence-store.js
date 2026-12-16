import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(fileURLToPath(new URL(".", import.meta.url)), "../../../..");

const FORBIDDEN = /password|passwd|secret|token|authorization|credential|cookie|cpf|email/i;

function assertSafe(value, path = "evidence") {
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      if (FORBIDDEN.test(key)) {
        throw new Error(`evidência não pode guardar ${key}`);
      }
      assertSafe(nested, `${path}.${key}`);
    }
  }
}

export function evidenceRoot() {
  return process.env.EVIDENCE_DIR ?? join(repoRoot, "var/evidencias");
}

export function writeEvidence(executionId, payload) {
  assertSafe(payload);
  const fileRef = join("var/evidencias", `${executionId}.json`);
  const absolute = join(evidenceRoot(), `${executionId}.json`);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, `${JSON.stringify(payload, null, 2)}\n`);
  return fileRef;
}
