import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getCollector } from "../workers/collectors/src/core/collector-factory.js";
import { looksLikeProtection } from "../workers/collectors/src/core/public-http.js";
import { classifyLocation, rankingBucket } from "../workers/collectors/src/core/location-validator.js";
import {
  parseJsonLdHtml,
  parseMagentoHtml,
  parseNextStoreInfo,
  parseStoreHtml,
  parseVtexCatalog,
} from "../workers/collectors/src/core/source-parsers.js";

const magentoHtml = `
<li class="item product product-item">
  <a class="product-item-link" href="/p.html">Marca</a>
  <a class="product-item-link" href="/p.html">Açúcar Refinado Pacote 1000g</a>
  <span data-price-amount="3.59"></span>
</li>`;

const jsonLdHtml = `
<script type="application/ld+json">
{"@type":"ItemList","itemListElement":[{"item":{"@type":"Product","name":"Açúcar Cristal 1kg","offers":{"price":"4.10"}}}]}
</script>`;

const vtexJson = JSON.stringify([
  {
    productName: "Açúcar Refinado 1kg",
    items: [{ nameComplete: "Açúcar Refinado 1kg", sellers: [{ commertialOffer: { Price: 3.39, IsAvailable: true } }] }],
  },
]);

const nextHtml = `
<script id="__NEXT_DATA__" type="application/json">
{"props":{"pageProps":{"storeInfo":{"loja":"Marília","endereco":"Rua de teste","numero":"50","cidade":"Marília","estado":"SP","cep":"17507-650"}}}}
</script>`;

test("cada rede do MVP tem coletor próprio registrado", () => {
  for (const key of ["mvp-1", "mvp-2", "mvp-3"]) {
    const collector = getCollector(key);
    assert.equal(collector.collectorKey, key);
    assert.equal(typeof collector.collect, "function");
  }
});

test("os parsers públicos extraem preço sem inventar filial", () => {
  assert.equal(parseMagentoHtml(magentoHtml, "acucar").packagePrice, "3.59");
  assert.equal(parseJsonLdHtml(jsonLdHtml, "acucar").packagePrice, "4.10");
  assert.equal(parseVtexCatalog(vtexJson, "acucar").packagePrice, "3.39");
  assert.equal(parseNextStoreInfo(nextHtml).address, "Rua de teste, 50");
});

test("preço de delivery fica fora do ranking principal", () => {
  const classification = classifyLocation({
    modality: "DELIVERY",
    store: { name: "Filial Norte", address: "Avenida de teste, 100", city: "Marília", state: "SP" },
    locationEvidence: { storeName: "Filial Norte", address: "Avenida de teste, 100", city: "Marília", state: "SP" },
  });
  assert.equal(classification, "UNVERIFIED");
  assert.equal(rankingBucket(classification), "fora");
});

test("preço sem filial confirmada não entra no ranking principal", () => {
  const classification = classifyLocation({
    modality: "IN_STORE",
    store: { name: "Filial Norte", address: "Avenida de teste, 100", city: "Marília", state: "SP" },
    locationEvidence: parseStoreHtml("<p>Marília SP</p>", { city: "Marília", state: "SP" }),
  });
  assert.notEqual(classification, "STORE_CONFIRMED");
  assert.equal(rankingBucket(classification), "regional");
});

test("configuração de captcha no HTML público não é tratada como desafio", () => {
  assert.equal(looksLikeProtection('{"configuracaocaptcha":{"chavesite":"abc"}}'), false);
  assert.equal(looksLikeProtection("Just a moment..."), true);
});

test("o mapa local das redes fica fora do Git", () => {
  const ignore = readFileSync(".gitignore", "utf8");
  assert.match(ignore, /var\/mvp-coletores\.json/);
  const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" });
  assert.equal(tracked.includes("var/mvp-coletores.json"), false);
  const example = readFileSync("workers/collectors/mvp-coletores.example.json", "utf8");
  assert.match(example, /"mvp-1"/);
  assert.match(example, /example\.invalid/);
});
