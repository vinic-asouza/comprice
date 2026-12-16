import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(fileURLToPath(new URL(".", import.meta.url)), "../../../..");

export function profilePath() {
  return process.env.MVP_COLLECTORS_FILE ?? join(repoRoot, "var/mvp-coletores.json");
}

export function loadCollectorProfile(collectorKey) {
  const path = profilePath();
  if (!existsSync(path)) {
    throw new Error("mapa local dos coletores ausente");
  }
  const parsed = JSON.parse(readFileSync(path, "utf8"));
  const profile = parsed?.collectors?.[collectorKey];
  if (!profile) {
    throw new Error("perfil local do coletor ausente");
  }
  return {
    queryTerm: parsed.queryTerm ?? "acucar",
    ...profile,
  };
}
