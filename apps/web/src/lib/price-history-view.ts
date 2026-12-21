export const HISTORY_PERIODS = [7, 30, 60, 90] as const;
export type HistoryPeriodDays = (typeof HISTORY_PERIODS)[number];

export type PriceHistoryPoint = {
  id: string;
  originUrl: string;
  evidenceRef: string;
  modality: string;
  classification: string;
  packagePrice: number;
  unitPrice: number;
  packageQuantity: number;
  minQuantity: number;
  promotionKind?: string | null;
  promotionCondition?: string | null;
  promotionValidUntil?: string | null;
  clubPrice?: number | null;
  clubCondition?: string | null;
  freshness: "CURRENT" | "HISTORICAL" | string;
  collectedAt: string;
  product: { id: string; name: string; brand?: { id: string; name: string } | null };
  supermarket: { id: string; name: string };
  store: { id: string; name: string; city?: string | null; state?: string | null };
};

const CURRENT_WINDOW_MS = 48 * 60 * 60 * 1000;

export function sinceIsoForPeriod(days: HistoryPeriodDays, nowMs = Date.now()) {
  return new Date(nowMs - days * 24 * 60 * 60 * 1000).toISOString();
}

export function effectiveFreshness(point: Pick<PriceHistoryPoint, "collectedAt" | "freshness">, nowMs = Date.now()) {
  const ts = Date.parse(point.collectedAt);
  if (!Number.isFinite(ts)) {
    return "HISTORICAL" as const;
  }
  if (point.freshness === "CURRENT" && nowMs - ts <= CURRENT_WINDOW_MS) {
    return "CURRENT" as const;
  }
  return "HISTORICAL" as const;
}

export function prepareHistoryView(
  points: PriceHistoryPoint[],
  productId = "",
  nowMs = Date.now(),
) {
  const filtered = points
    .filter((point) => (!productId ? true : point.product.id === productId))
    .map((point) => ({
      ...point,
      effectiveFreshness: effectiveFreshness(point, nowMs),
    }))
    .sort((a, b) => Date.parse(b.collectedAt) - Date.parse(a.collectedAt));

  const prices = filtered.map((point) => Number(point.packagePrice)).filter((value) => Number.isFinite(value));
  const minPrice = prices.length ? Math.min(...prices).toFixed(2) : null;
  const maxPrice = prices.length ? Math.max(...prices).toFixed(2) : null;
  const currentCount = filtered.filter((p) => p.effectiveFreshness === "CURRENT").length;
  const historicalCount = filtered.length - currentCount;

  return {
    points: filtered,
    minPrice,
    maxPrice,
    currentCount,
    historicalCount,
  };
}
