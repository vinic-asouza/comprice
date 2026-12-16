const RANKING = {
  STORE_CONFIRMED: "principal",
  REGION_CONFIRMED: "regional",
  UNVERIFIED: "fora",
};

function sameText(left, right) {
  return Boolean(left && right && String(left).trim().toLowerCase() === String(right).trim().toLowerCase());
}

export function rankingBucket(classification) {
  return RANKING[classification] ?? "fora";
}

export function classifyLocation(input) {
  const modality = input.modality ?? "UNKNOWN";
  if (modality === "DELIVERY") {
    return "UNVERIFIED";
  }

  const store = input.store ?? {};
  const evidence = input.locationEvidence ?? {};
  const postalOnly =
    Boolean(evidence.postalCode) &&
    !evidence.storeName &&
    !evidence.address &&
    !evidence.city;

  if (postalOnly) {
    return "UNVERIFIED";
  }

  const storeNameMatch = sameText(evidence.storeName, store.name);
  const addressMatch = sameText(evidence.address, store.address);
  const cityMatch = sameText(evidence.city, store.city);
  const stateMatch = sameText(evidence.state, store.state);
  const inStore = modality === "IN_STORE";

  if (inStore && (storeNameMatch || addressMatch) && cityMatch && stateMatch) {
    return "STORE_CONFIRMED";
  }

  if (cityMatch && stateMatch) {
    return "REGION_CONFIRMED";
  }

  return "UNVERIFIED";
}
