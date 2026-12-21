import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const EVIDENCE_ROOT = path.resolve(process.cwd(), "..", "..", "var", "evidencias");

export function resolveSafeEvidencePath(ref: string, baseDir = EVIDENCE_ROOT) {
  const cleaned = ref.trim().replace(/^var\/evidencias\//, "");
  if (!cleaned || cleaned.includes("..") || path.isAbsolute(cleaned)) {
    return null;
  }
  const resolved = path.resolve(baseDir, cleaned);
  if (!resolved.startsWith(`${baseDir}${path.sep}`)) {
    return null;
  }
  return resolved;
}

export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get("ref") ?? "";
  const safePath = resolveSafeEvidencePath(ref);
  if (!safePath) {
    return NextResponse.json({ error: "Referência de evidência inválida." }, { status: 400 });
  }
  try {
    const content = await readFile(/*turbopackIgnore: true*/ safePath, "utf8");
    return NextResponse.json({ ref, content });
  } catch {
    return NextResponse.json({ error: "Evidência local não encontrada." }, { status: 404 });
  }
}
