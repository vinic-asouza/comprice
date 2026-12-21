export const HISTORY_WINDOWS_DAYS = [7, 30, 60, 90];
const CURRENT_MAX_AGE_MS = 48 * 60 * 60 * 1000;

export function historyWindowSince(days, nowMs = Date.now()) {
  if (!HISTORY_WINDOWS_DAYS.includes(days)) {
    throw new Error("período inválido: use 7, 30, 60 ou 90 dias");
  }
  return new Date(nowMs - days * 24 * 60 * 60 * 1000).toISOString();
}

export function classifyPriceFreshness(collectedAt, nowMs = Date.now()) {
  const ts = Date.parse(collectedAt);
  if (!Number.isFinite(ts)) {
    return "HISTORICAL";
  }
  return nowMs - ts <= CURRENT_MAX_AGE_MS ? "CURRENT" : "HISTORICAL";
}

export function filterHistoryByWindow(entries, days, nowMs = Date.now()) {
  const sinceMs = Date.parse(historyWindowSince(days, nowMs));
  return entries
    .filter((entry) => {
      const ts = Date.parse(entry.collectedAt);
      return Number.isFinite(ts) && ts >= sinceMs;
    })
    .map((entry) => ({
      ...entry,
      freshness: classifyPriceFreshness(entry.collectedAt, nowMs),
    }))
    .sort((a, b) => Date.parse(b.collectedAt) - Date.parse(a.collectedAt));
}
