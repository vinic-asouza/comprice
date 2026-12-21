export type SearchListItem = {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  packageQuantity?: number;
  alternativeProductIds?: string[];
};

export type SearchResultRecord = {
  id: string;
  product: { id: string; name: string; brand?: { name: string } | null };
  supermarket: { id: string; name: string };
  store: { id: string; name: string; city?: string | null; state?: string | null };
  matchKind: string;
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
  collectedAt: string;
};

export type EvaluatedOffer = {
  resultId: string;
  productId: string;
  productName: string;
  brandName: string | null;
  supermarketId: string;
  supermarketName: string;
  storeId: string;
  storeName: string;
  matchKind: string;
  packagesNeeded: number;
  packagePrice: string;
  unitPrice: string;
  totalCost: string;
  totalCostCents: number;
  minQuantity: number;
  promotionKind: string;
  promotionCondition: string | null;
  promotionValidUntil: string | null;
  clubPrice: string | null;
  clubCondition: string | null;
  modality: string;
  classification: string;
  originUrl: string;
  evidenceRef: string;
  collectedAt: string;
  isStale: boolean;
};

const DEFAULT_MAX_AGE_HOURS = 48;

function toCents(value: number) {
  return Math.round(Number(value) * 100);
}

function formatCents(cents: number) {
  return (cents / 100).toFixed(2);
}

export function isStalePrice(collectedAt: string, nowMs = Date.now(), maxAgeHours = DEFAULT_MAX_AGE_HOURS) {
  const timestamp = Date.parse(collectedAt);
  if (!Number.isFinite(timestamp)) {
    return true;
  }
  return nowMs - timestamp > maxAgeHours * 60 * 60 * 1000;
}

function evaluateOffer(item: SearchListItem, result: SearchResultRecord, stale: boolean): EvaluatedOffer {
  const pkgQty = result.packageQuantity > 0 ? result.packageQuantity : item.packageQuantity ?? 1;
  const minQty = Math.max(1, Math.trunc(result.minQuantity || 1));
  const packages = Math.max(Math.ceil(item.quantity / pkgQty), minQty);
  const priceCents = toCents(result.packagePrice);
  const totalCents = priceCents * packages;

  return {
    resultId: result.id,
    productId: result.product.id,
    productName: result.product.name,
    brandName: result.product.brand?.name ?? null,
    supermarketId: result.supermarket.id,
    supermarketName: result.supermarket.name,
    storeId: result.store.id,
    storeName: result.store.name,
    matchKind: result.matchKind,
    packagesNeeded: packages,
    packagePrice: formatCents(priceCents),
    unitPrice: Number(result.unitPrice).toFixed(4),
    totalCost: formatCents(totalCents),
    totalCostCents: totalCents,
    minQuantity: minQty,
    promotionKind: result.promotionKind ?? "NONE",
    promotionCondition: result.promotionCondition ?? null,
    promotionValidUntil: result.promotionValidUntil ?? null,
    clubPrice: result.clubPrice !== undefined && result.clubPrice !== null ? formatCents(toCents(result.clubPrice)) : null,
    clubCondition: result.clubCondition ?? null,
    modality: result.modality,
    classification: result.classification,
    originUrl: result.originUrl,
    evidenceRef: result.evidenceRef,
    collectedAt: result.collectedAt,
    isStale: stale,
  };
}

function matchesItem(item: SearchListItem, result: SearchResultRecord) {
  if (result.product.id === item.productId) {
    return true;
  }
  return (item.alternativeProductIds ?? []).includes(result.product.id);
}

export function compareSearchForView(
  items: SearchListItem[],
  results: SearchResultRecord[],
  options: { nowMs?: number; maxAgeHours?: number } = {},
) {
  const nowMs = options.nowMs ?? Date.now();
  const maxAgeHours = options.maxAgeHours ?? DEFAULT_MAX_AGE_HOURS;

  const principal: SearchResultRecord[] = [];
  const regional: SearchResultRecord[] = [];
  const stale: SearchResultRecord[] = [];
  const excluded: SearchResultRecord[] = [];

  for (const result of results) {
    const hasTrace = Boolean(result.originUrl?.trim() && result.evidenceRef?.trim());
    if (!hasTrace || result.modality === "DELIVERY") {
      excluded.push(result);
      continue;
    }
    if (isStalePrice(result.collectedAt, nowMs, maxAgeHours)) {
      stale.push(result);
      continue;
    }
    if (result.classification === "STORE_CONFIRMED" && result.modality === "IN_STORE") {
      principal.push(result);
    } else if (result.classification === "REGION_CONFIRMED") {
      regional.push(result);
    } else {
      excluded.push(result);
    }
  }

  const byProduct = items.map((item) => {
    const offers = principal
      .filter((r) => matchesItem(item, r))
      .map((r) => evaluateOffer(item, r, false))
      .sort((a, b) => a.totalCostCents - b.totalCostCents);

    const regionalOffers = regional
      .filter((r) => matchesItem(item, r))
      .map((r) => evaluateOffer(item, r, false))
      .sort((a, b) => a.totalCostCents - b.totalCostCents);

    const staleOffers = stale
      .filter((r) => matchesItem(item, r))
      .map((r) => evaluateOffer(item, r, true))
      .sort((a, b) => a.totalCostCents - b.totalCostCents);

    return {
      listItemId: item.id,
      productId: item.productId,
      productName: item.productName,
      requestedQuantity: item.quantity,
      bestOffer: offers[0] ?? null,
      offers,
      regionalOffers,
      staleOffers,
    };
  });

  const storeMap = new Map<string, { storeId: string; storeName: string; supermarketId: string; supermarketName: string }>();
  for (const r of principal) {
    if (!storeMap.has(r.store.id)) {
      storeMap.set(r.store.id, {
        storeId: r.store.id,
        storeName: r.store.name,
        supermarketId: r.supermarket.id,
        supermarketName: r.supermarket.name,
      });
    }
  }

  const byStore = [...storeMap.values()]
    .map((store) => {
      let totalCents = 0;
      let found = 0;
      let missing = 0;
      let equivalents = 0;
      const picked: EvaluatedOffer[] = [];

      for (const item of items) {
        const best = principal
          .filter((r) => r.store.id === store.storeId && matchesItem(item, r))
          .map((r) => evaluateOffer(item, r, false))
          .sort((a, b) => a.totalCostCents - b.totalCostCents)[0];

        if (!best) {
          missing += 1;
          continue;
        }
        found += 1;
        if (best.matchKind !== "EXACT") {
          equivalents += 1;
        }
        totalCents += best.totalCostCents;
        picked.push(best);
      }

      return {
        ...store,
        found,
        missing,
        equivalents,
        totalCost: formatCents(totalCents),
        totalCostCents: totalCents,
        savings: "0.00",
        items: picked,
      };
    })
    .sort((a, b) => b.found - a.found || a.totalCostCents - b.totalCostCents);

  const completeStores = byStore.filter((s) => s.missing === 0);
  const highestComplete = completeStores.length ? Math.max(...completeStores.map((s) => s.totalCostCents)) : 0;
  for (const store of byStore) {
    if (store.missing === 0 && highestComplete > store.totalCostCents) {
      store.savings = formatCents(highestComplete - store.totalCostCents);
    }
  }

  const combinationItems: EvaluatedOffer[] = [];
  const usedStoreIds = new Set<string>();
  let comboCents = 0;
  let comboMissing = 0;

  for (const entry of byProduct) {
    if (!entry.bestOffer) {
      comboMissing += 1;
      continue;
    }
    combinationItems.push(entry.bestOffer);
    usedStoreIds.add(entry.bestOffer.storeId);
    comboCents += entry.bestOffer.totalCostCents;
  }

  const bestSingle = completeStores[0] ?? null;
  const savingsVsBestSingle =
    comboMissing === 0 && bestSingle && bestSingle.totalCostCents > comboCents
      ? formatCents(bestSingle.totalCostCents - comboCents)
      : "0.00";

  return {
    byProduct,
    byStore,
    bestCombination: {
      storeIds: [...usedStoreIds],
      storeCount: usedStoreIds.size,
      found: combinationItems.length,
      missing: comboMissing,
      totalCost: formatCents(comboCents),
      savingsVsBestSingle,
      items: combinationItems,
    },
    regionalResults: regional,
    staleResults: stale,
    excludedCount: excluded.length,
  };
}
