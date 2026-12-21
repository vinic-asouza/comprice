import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const SENSITIVE_KEY = /(token|secret|password|authorization|cookie|apikey|api_key|credential|private_key)/i;

export function sanitizeLogData(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeLogData(item));
  if (typeof value === "object") {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      clean[key] = SENSITIVE_KEY.test(key) ? "[REDACTED]" : sanitizeLogData(val);
    }
    return clean;
  }
  return value;
}

export function defaultLogFilePath() {
  return path.resolve(process.env.COLLECTOR_LOG_FILE || path.join(process.cwd(), "var", "logs", "collectors.ndjson"));
}

export function logStructuredEvent(event, payload = {}, options = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level: payload.level ?? "info",
    event,
    searchId: payload.searchId ?? null,
    executionId: payload.executionId ?? null,
    collectorKey: payload.collectorKey ?? null,
    storeId: payload.storeId ?? null,
    status: payload.status ?? null,
    ...sanitizeLogData(payload),
  };
  const filePath = options.filePath ?? defaultLogFilePath();
  mkdirSync(path.dirname(filePath), { recursive: true });
  appendFileSync(filePath, `${JSON.stringify(entry)}\n`, "utf8");
  return entry;
}
