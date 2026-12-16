export const collectorKey = "example-success";

export async function collect(context) {
  return {
    originUrl: "local://example-success",
    collectedAt: new Date().toISOString(),
    method: "EXAMPLE",
    modality: "IN_STORE",
    locationEvidence: {
      storeName: context.store.name,
      address: context.store.address,
      city: context.store.city,
      state: context.store.state,
    },
    rawData: {
      productName: "Produto de exemplo",
      packagePrice: "10.90",
      packageQuantity: "1",
    },
    packagePrice: "10.90",
    packageQuantity: "1",
  };
}
