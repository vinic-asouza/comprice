import { loadCollectorProfile } from "./profile-store.js";
import { fetchPublic } from "./public-http.js";
import { fetchWithPlaywright } from "./playwright-page.js";
import {
  detectDelivery,
  parseJsonLdHtml,
  parseMagentoHtml,
  parseNextStoreInfo,
  parseStoreHtml,
  parseVtexCatalog,
} from "./source-parsers.js";

async function readSource(source) {
  if (source.kind === "playwright") {
    return fetchWithPlaywright(source.url);
  }
  return fetchPublic(source.url, {
    accept: source.kind === "vtex-catalog" ? "application/json" : "text/html,application/json",
  });
}

function parsePrice(source, page, queryTerm) {
  if (source.kind === "vtex-catalog") {
    return parseVtexCatalog(page.body, queryTerm);
  }
  if (source.kind === "jsonld-html") {
    return parseJsonLdHtml(page.body, queryTerm);
  }
  if (source.kind === "magento-html" || source.kind === "playwright") {
    return parseMagentoHtml(page.body, queryTerm) ?? parseJsonLdHtml(page.body, queryTerm);
  }
  return null;
}

async function readLocation(profile) {
  if (!profile.storePageUrl) {
    return {};
  }
  const page = await fetchPublic(profile.storePageUrl);
  if (profile.storePageKind === "next-store") {
    return parseNextStoreInfo(page.body) ?? {};
  }
  return parseStoreHtml(page.body, profile.storeHints ?? {});
}

export async function collectFromProfile(collectorKey, context) {
  const profile = loadCollectorProfile(collectorKey);
  const errors = [];
  let priced = null;
  let used = null;

  for (const source of profile.sources ?? []) {
    try {
      const page = await readSource(source);
      const product = parsePrice(source, page, profile.queryTerm);
      if (product) {
        priced = { product, page, source };
        used = source;
        break;
      }
      errors.push(`${source.kind}: sem preço público`);
    } catch (error) {
      errors.push(`${source.kind}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (!priced && profile.playwrightUrl) {
    try {
      const page = await fetchWithPlaywright(profile.playwrightUrl);
      const product = parseMagentoHtml(page.body, profile.queryTerm) ?? parseJsonLdHtml(page.body, profile.queryTerm);
      if (product) {
        priced = { product, page, source: { kind: "playwright", url: profile.playwrightUrl } };
        used = priced.source;
      }
    } catch (error) {
      errors.push(`playwright: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (!priced) {
    throw new Error(errors.join(" | ") || "nenhuma fonte pública devolveu preço");
  }

  let locationEvidence = {};
  try {
    locationEvidence = await readLocation(profile);
  } catch (error) {
    locationEvidence = {
      city: context.store?.city ?? null,
      state: context.store?.state ?? null,
    };
    errors.push(`loja: ${error instanceof Error ? error.message : String(error)}`);
  }

  const delivery = profile.priceModality === "DELIVERY" || detectDelivery(priced.page.body);
  return {
    originUrl: priced.page.url,
    collectedAt: new Date().toISOString(),
    method: used.kind === "playwright" ? "PLAYWRIGHT" : used.kind === "vtex-catalog" ? "API" : "PAGE",
    modality: delivery ? "DELIVERY" : profile.priceModality ?? "UNKNOWN",
    locationEvidence,
    rawData: {
      productName: priced.product.name,
      packagePrice: priced.product.packagePrice,
      sourceKind: used.kind,
      notes: errors,
    },
    packagePrice: priced.product.packagePrice,
    packageQuantity: priced.product.packageQuantity ?? "1",
  };
}
