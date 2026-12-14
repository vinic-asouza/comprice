import { normalizePackage } from "../catalog/normalize-package.mjs";

const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const dataConnectUrl =
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql";

async function authPost(path, body) {
  const response = await fetch(`${authBase}/${path}?key=demo-api-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`${path} ${response.status} ${JSON.stringify(payload)}`);
  }
  return payload;
}

function authClaims(idToken) {
  const payload = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString());
  return { sub: payload.sub ?? payload.user_id, email: payload.email, email_verified: false };
}

async function graphql(idToken, query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      variables,
      extensions: { impersonate: { authClaims: authClaims(idToken) } },
    }),
  });
  const payload = await response.json();
  return { ok: response.ok && !payload.errors?.length, payload };
}

async function must(idToken, query, variables) {
  const result = await graphql(idToken, query, variables);
  if (!result.ok) {
    throw new Error(JSON.stringify(result.payload.errors ?? result.payload));
  }
  return result.payload.data;
}

const signedUp = await authPost("accounts:signUp", {
  email: `catalogo-${Date.now()}@example.com`,
  password: `Local-${Date.now()}-Comprice`,
  returnSecureToken: true,
});
const idToken = signedUp.idToken;

await must(
  idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
  }`,
  { displayName: "Catálogo" },
);

const brand = await must(
  idToken,
  `mutation CreateBrand($name: String!) @auth(level: USER) { brand_insert(data: { name: $name }) }`,
  { name: `Marca ${Date.now()}` },
);
const category = await must(
  idToken,
  `mutation CreateCategory($name: String!) @auth(level: USER) { category_insert(data: { name: $name }) }`,
  { name: `Categoria ${Date.now()}` },
);

async function product(name) {
  const created = await must(
    idToken,
    `mutation CreateProduct($name: String!, $brandId: UUID!, $categoryId: UUID!) @auth(level: USER) {
      product_insert(data: { name: $name, brand: { id: $brandId }, category: { id: $categoryId }, status: ACTIVE })
    }`,
    { name, brandId: brand.brand_insert.id, categoryId: category.category_insert.id },
  );
  return created.product_insert.id;
}

const rice = await product("Arroz 5 kg");
const riceSmall = await product("Arroz 1 kg");
const pack = normalizePackage({ quantity: 5, unit: "kg", packagePrice: 27.5 });

await must(
  idToken,
  `mutation SetProductUnit($productId: UUID!, $dimension: MeasureDimension!, $packageQuantity: Float!, $packageLabel: String, $packagePrice: Float!)
    @auth(expr: "auth.uid != '' && vars.packageQuantity > 0 && vars.packagePrice >= 0") {
    productUnit_insert(data: {
      product: { id: $productId }
      dimension: $dimension
      packageQuantity: $packageQuantity
      packageLabel: $packageLabel
      packagePrice: $packagePrice
      unitPrice_expr: "vars.packagePrice / vars.packageQuantity"
    })
  }`,
  {
    productId: rice,
    dimension: pack.dimension,
    packageQuantity: pack.packageQuantity,
    packageLabel: "5 kg",
    packagePrice: pack.packagePrice,
  },
);

const stored = await must(
  idToken,
  `query ProductPackaging($productId: UUID!) @auth(level: USER) {
    productUnits(where: { productId: { eq: $productId } }, limit: 1) {
      packageQuantity
      unitPrice
    }
  }`,
  { productId: rice },
);
const unit = stored.productUnits[0];
if (Number(unit.packageQuantity) !== 5000) {
  throw new Error(`quantidade base inesperada: ${unit.packageQuantity}`);
}
if (Math.abs(Number(unit.unitPrice) - pack.unitPrice) > 0.000001) {
  throw new Error(`preço por unidade inesperado: ${unit.unitPrice}`);
}

await must(
  idToken,
  `mutation SetProductEquivalence($productId: UUID!, $relatedProductId: UUID!, $kind: EquivalenceKind!, $proportion: Float)
    @auth(expr: "auth.uid != '' && vars.productId != vars.relatedProductId") {
    productEquivalence_insert(data: {
      product: { id: $productId }
      relatedProduct: { id: $relatedProductId }
      kind: $kind
      proportion: $proportion
    })
  }`,
  { productId: rice, relatedProductId: riceSmall, kind: "EQUIVALENT", proportion: 5 },
);

const relation = await must(
  idToken,
  `query ProductRelation($productId: UUID!, $relatedProductId: UUID!) @auth(level: USER) {
    productEquivalences(where: { productId: { eq: $productId }, relatedProductId: { eq: $relatedProductId } }, limit: 1) {
      kind
    }
  }`,
  { productId: rice, relatedProductId: riceSmall },
);
if (relation.productEquivalences[0]?.kind !== "EQUIVALENT") {
  throw new Error(`equivalência inesperada: ${JSON.stringify(relation)}`);
}

const same = await graphql(
  idToken,
  `mutation SetProductEquivalence($productId: UUID!, $relatedProductId: UUID!, $kind: EquivalenceKind!)
    @auth(expr: "auth.uid != '' && vars.productId != vars.relatedProductId") {
    productEquivalence_insert(data: { product: { id: $productId }, relatedProduct: { id: $relatedProductId }, kind: $kind })
  }`,
  { productId: rice, relatedProductId: rice, kind: "IDENTICAL" },
);
if (same.ok) {
  throw new Error("o produto não pode ser equivalente a ele mesmo");
}

const found = await must(
  idToken,
  `query SearchProducts($term: String!, $limit: Int!) @auth(expr: "auth.uid != '' && vars.limit > 0 && vars.limit <= 50") {
    products(where: { name: { contains: $term }, status: { eq: ACTIVE } }, limit: $limit) { id }
  }`,
  { term: "Arroz", limit: 10 },
);
if (found.products.length < 2) {
  throw new Error("a busca não devolveu os dois produtos");
}

console.log("catalog-equivalence-ok");
