import { decodeHtml, stripTags } from "./public-http.js";

function money(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const text = String(value).trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) {
    return null;
  }
  return text;
}

function matchesQuery(name, queryTerm) {
  if (!queryTerm) {
    return true;
  }
  const haystack = decodeHtml(name).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const needle = String(queryTerm).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return haystack.includes(needle);
}

export function parseMagentoHtml(html, queryTerm) {
  const blocks = String(html).split(/<li[^>]*class="[^"]*product-item/i).slice(1);
  const products = [];
  for (const block of blocks) {
    const price = money((block.match(/data-price-amount="([^"]+)"/) ?? [])[1]);
    const names = [...block.matchAll(/class="[^"]*product-item-link[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)].map((item) =>
      stripTags(item[1]),
    );
    const name = names.at(-1) ?? names[0];
    if (!price || !name) {
      continue;
    }
    products.push({ name, packagePrice: price, packageQuantity: "1" });
  }
  return products.find((item) => matchesQuery(item.name, queryTerm)) ?? products[0] ?? null;
}

export function parseJsonLdHtml(html, queryTerm) {
  const scripts = [...String(html).matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const products = [];
  for (const script of scripts) {
    try {
      const data = JSON.parse(script[1]);
      const lists = data?.["@type"] === "ItemList" ? data.itemListElement ?? [] : [];
      for (const entry of lists) {
        const item = entry.item ?? entry;
        const price = money(item?.offers?.price ?? item?.offers?.[0]?.price);
        const name = item?.name;
        if (price && name) {
          products.push({ name, packagePrice: price, packageQuantity: "1" });
        }
      }
    } catch {
      // JSON-LD inválido não derruba a fonte seguinte.
    }
  }
  return products.find((item) => matchesQuery(item.name, queryTerm)) ?? products[0] ?? null;
}

export function parseVtexCatalog(payload, queryTerm) {
  const items = typeof payload === "string" ? JSON.parse(payload) : payload;
  if (!Array.isArray(items)) {
    return null;
  }
  const products = [];
  for (const product of items) {
    const sku = product.items?.[0];
    const offer = sku?.sellers?.[0]?.commertialOffer;
    const price = money(offer?.Price);
    const name = product.productName ?? sku?.nameComplete;
    if (!price || !name || offer?.IsAvailable === false) {
      continue;
    }
    products.push({ name, packagePrice: price, packageQuantity: "1" });
  }
  return products.find((item) => matchesQuery(item.name, queryTerm)) ?? products[0] ?? null;
}

export function parseNextStoreInfo(html) {
  const match = String(html).match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) {
    return null;
  }
  const data = JSON.parse(match[1]);
  const store = data?.props?.pageProps?.storeInfo;
  if (!store) {
    return null;
  }
  const address = [store.endereco, store.numero].filter(Boolean).join(", ");
  return {
    storeName: store.loja ?? null,
    address: address || null,
    city: store.cidade ?? null,
    state: store.estado ?? null,
    postalCode: store.cep ?? null,
  };
}

export function parseStoreHtml(html, hints = {}) {
  const text = stripTags(html);
  const postal = (text.match(/\b\d{5}-?\d{3}\b/) ?? [])[0] ?? null;
  const city = hints.city && text.toLowerCase().includes(String(hints.city).toLowerCase()) ? hints.city : null;
  const state = hints.state && new RegExp(`\\b${hints.state}\\b`, "i").test(text) ? hints.state : null;
  const storeName =
    hints.storeName && text.toLowerCase().includes(String(hints.storeName).toLowerCase()) ? hints.storeName : null;
  let address = null;
  if (hints.address) {
    const compactHint = String(hints.address).replace(/\s+/g, " ").toLowerCase();
    if (text.toLowerCase().includes(compactHint) || (hints.addressNumber && text.includes(String(hints.addressNumber)))) {
      address = hints.address;
    }
  }
  if (!address && hints.addressNumber && text.includes(String(hints.addressNumber))) {
    address = hints.address ?? text.slice(Math.max(0, text.indexOf(String(hints.addressNumber)) - 40), text.indexOf(String(hints.addressNumber)) + 20);
  }
  return {
    storeName,
    address,
    city,
    state,
    postalCode: postal,
  };
}

export function detectDelivery(html) {
  const text = stripTags(html).toLowerCase();
  return /delivery|entrega|compra online|preço de atacado|supermercado online/.test(text);
}
