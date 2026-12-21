function toCents(value) {
  const numeric = Number(String(value).replace(",", "."));
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new Error("valor monetário inválido");
  }
  return Math.round(numeric * 100);
}

function formatCents(cents) {
  return (cents / 100).toFixed(2);
}

export function packagesForItem(requestedQuantity, packageQuantity, minQuantity = 1) {
  const qty = Number(requestedQuantity);
  const pkg = Number(packageQuantity);
  const min = Math.max(1, Math.trunc(Number(minQuantity) || 1));
  if (!(qty > 0) || !(pkg > 0)) {
    throw new Error("quantidade ou embalagem inválida");
  }
  return Math.max(Math.ceil(qty / pkg), min);
}

export function classifyResultBucket(result) {
  const hasOrigin = Boolean(result.originUrl && String(result.originUrl).trim());
  const hasEvidence = Boolean(result.evidenceRef && String(result.evidenceRef).trim());
  if (!hasOrigin || !hasEvidence) {
    return "excluded";
  }
  if (result.modality === "DELIVERY") {
    return "excluded";
  }
  if (result.classification === "STORE_CONFIRMED" && result.modality === "IN_STORE") {
    return "principal";
  }
  if (result.classification === "REGION_CONFIRMED") {
    return "regional";
  }
  return "excluded";
}

function evaluateOffer(item, result) {
  const packages = packagesForItem(item.quantity, result.packageQuantity ?? item.packageQuantity ?? 1, result.minQuantity ?? 1);
  const packagePriceCents = toCents(result.packagePrice);
  const totalCents = packagePriceCents * packages;
  const clubPriceCents =
    result.clubPrice !== undefined && result.clubPrice !== null && result.clubPrice !== ""
      ? toCents(result.clubPrice)
      : null;

  return {
    resultId: result.id ?? null,
    productId: result.productId,
    productName: result.productName ?? item.productName ?? null,
    supermarketId: result.supermarketId,
    supermarketName: result.supermarketName ?? null,
    storeId: result.storeId,
    storeName: result.storeName ?? null,
    matchKind: result.matchKind ?? "EXACT",
    packagesNeeded: packages,
    minQuantity: Math.max(1, Math.trunc(Number(result.minQuantity) || 1)),
    packagePrice: formatCents(packagePriceCents),
    totalCost: formatCents(totalCents),
    totalCostCents: totalCents,
    unitPrice: result.unitPrice !== undefined && result.unitPrice !== null ? String(result.unitPrice) : null,
    promotionKind: result.promotionKind ?? "NONE",
    promotionCondition: result.promotionCondition ?? null,
    promotionValidUntil: result.promotionValidUntil ?? null,
    clubPrice: clubPriceCents !== null ? formatCents(clubPriceCents) : null,
    clubTotalCost: clubPriceCents !== null ? formatCents(clubPriceCents * packages) : null,
    clubCondition: result.clubCondition ?? null,
    modality: result.modality,
    classification: result.classification,
    originUrl: result.originUrl,
    evidenceRef: result.evidenceRef,
    collectedAt: result.collectedAt ?? null,
  };
}

function matchesItem(item, result) {
  if (result.listItemId && item.id) {
    return result.listItemId === item.id;
  }
  if (result.productId === item.productId) {
    return true;
  }
  const alternatives = item.alternativeProductIds ?? [];
  return alternatives.includes(result.productId);
}

export function compareSearchResults({ items = [], results = [] } = {}) {
  const principal = [];
  const regional = [];
  const excluded = [];

  for (const result of results) {
    const bucket = classifyResultBucket(result);
    if (bucket === "principal") {
      principal.push(result);
    } else if (bucket === "regional") {
      regional.push(result);
    } else {
      excluded.push(result);
    }
  }

  const byProduct = items.map((item) => {
    const offers = principal
      .filter((r) => matchesItem(item, r))
      .map((r) => evaluateOffer(item, r))
      .sort((a, b) => a.totalCostCents - b.totalCostCents);

    const regionalOffers = regional
      .filter((r) => matchesItem(item, r))
      .map((r) => evaluateOffer(item, r))
      .sort((a, b) => a.totalCostCents - b.totalCostCents);

    return {
      listItemId: item.id ?? null,
      productId: item.productId,
      productName: item.productName ?? null,
      requestedQuantity: item.quantity,
      bestOffer: offers[0] ?? null,
      offers,
      regionalOffers,
    };
  });

  const storeMap = new Map();
  for (const result of principal) {
    if (!storeMap.has(result.storeId)) {
      storeMap.set(result.storeId, {
        storeId: result.storeId,
        storeName: result.storeName ?? null,
        supermarketId: result.supermarketId,
        supermarketName: result.supermarketName ?? null,
      });
    }
  }

  const byStore = [...storeMap.values()]
    .map((store) => {
      let totalCents = 0;
      let found = 0;
      let missing = 0;
      let equivalents = 0;
      const picked = [];

      for (const item of items) {
        const storeOffers = principal
          .filter((r) => r.storeId === store.storeId && matchesItem(item, r))
          .map((r) => evaluateOffer(item, r))
          .sort((a, b) => a.totalCostCents - b.totalCostCents);

        const best = storeOffers[0];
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
        items: picked,
      };
    })
    .sort((a, b) => b.found - a.found || a.totalCostCents - b.totalCostCents);

  const completeStores = byStore.filter((s) => s.missing === 0);
  const highestCompleteCents = completeStores.length
    ? Math.max(...completeStores.map((s) => s.totalCostCents))
    : 0;

  for (const store of byStore) {
    store.savings =
      store.missing === 0 && highestCompleteCents > store.totalCostCents
        ? formatCents(highestCompleteCents - store.totalCostCents)
        : "0.00";
  }

  const combinationItems = [];
  const storesUsed = new Set();
  let combinationTotalCents = 0;
  let combinationMissing = 0;

  for (const entry of byProduct) {
    if (!entry.bestOffer) {
      combinationMissing += 1;
      continue;
    }
    combinationItems.push(entry.bestOffer);
    storesUsed.add(entry.bestOffer.storeId);
    combinationTotalCents += entry.bestOffer.totalCostCents;
  }

  const bestSingleComplete = completeStores[0] ?? null;
  const savingsVsBestSingle =
    combinationMissing === 0 && bestSingleComplete && bestSingleComplete.totalCostCents > combinationTotalCents
      ? formatCents(bestSingleComplete.totalCostCents - combinationTotalCents)
      : "0.00";

  return {
    byProduct,
    byStore,
    bestCombination: {
      storeIds: [...storesUsed],
      storeCount: storesUsed.size,
      found: combinationItems.length,
      missing: combinationMissing,
      totalCost: formatCents(combinationTotalCents),
      savingsVsBestSingle,
      items: combinationItems,
    },
    regionalResults: regional,
    excludedCount: excluded.length,
  };
}
