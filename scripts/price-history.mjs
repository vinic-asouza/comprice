import { historyWindowSince } from "../workers/collectors/src/core/price-history.js";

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
  if (!response.ok) throw new Error(`${path} ${response.status} ${JSON.stringify(payload)}`);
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

async function serverGraphql(query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length) throw new Error(JSON.stringify(payload.errors ?? payload));
  return payload.data;
}

const stamp = Date.now();
const owner = await authPost("accounts:signUp", {
  email: `hist-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});
const outsider = await authPost("accounts:signUp", {
  email: `hist-fora-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});

for (const [token, name] of [
  [owner.idToken, "Histórico"],
  [outsider.idToken, "Fora"],
]) {
  const res = await graphql(
    token,
    `mutation EnsureUser($displayName: String) @auth(level: USER) {
      user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
    }`,
    { displayName: name },
  );
  if (!res.ok) throw new Error(JSON.stringify(res.payload));
}

const family = await serverGraphql(
  `mutation F($name: String!) @auth(level: NO_ACCESS) { family_insert(data: { name: $name }) }`,
  { name: `Família hist ${stamp}` },
);
const ownerUser = await serverGraphql(
  `query U($email: String!) @auth(level: NO_ACCESS) { users(where: { email: { eq: $email } }, limit: 1) { id } }`,
  { email: owner.email },
);
await serverGraphql(
  `mutation M($familyId: UUID!, $userId: UUID!) @auth(level: NO_ACCESS) {
    familyMember_insert(data: { family: { id: $familyId }, user: { id: $userId }, role: ADMIN })
  }`,
  { familyId: family.family_insert.id, userId: ownerUser.users[0].id },
);

const brand = await serverGraphql(
  `mutation B($name: String!) @auth(level: NO_ACCESS) { brand_insert(data: { name: $name }) }`,
  { name: `Marca hist ${stamp}` },
);
const category = await serverGraphql(
  `mutation C($name: String!) @auth(level: NO_ACCESS) { category_insert(data: { name: $name }) }`,
  { name: `Cat hist ${stamp}` },
);
const product = await serverGraphql(
  `mutation P($name: String!, $b: UUID!, $c: UUID!) @auth(level: NO_ACCESS) {
    product_insert(data: { name: $name, brand: { id: $b }, category: { id: $c }, status: ACTIVE })
  }`,
  { name: `Café ${stamp}`, b: brand.brand_insert.id, c: category.category_insert.id },
);
const supermarket = await serverGraphql(
  `mutation S($name: String!) @auth(level: NO_ACCESS) { supermarket_insert(data: { name: $name }) }`,
  { name: `Rede hist ${stamp}` },
);
const store = await serverGraphql(
  `mutation St($s: UUID!, $name: String!) @auth(level: NO_ACCESS) {
    supermarketStore_insert(data: { supermarket: { id: $s }, name: $name })
  }`,
  { s: supermarket.supermarket_insert.id, name: `Filial hist ${stamp}` },
);

const now = Date.now();
const points = [
  { daysAgo: 1, price: 18.9, freshness: "CURRENT" },
  { daysAgo: 15, price: 17.5, freshness: "HISTORICAL" },
  { daysAgo: 75, price: 16.0, freshness: "HISTORICAL" },
];

for (const point of points) {
  await serverGraphql(
    `mutation Rec(
      $familyId: UUID!, $productId: UUID!, $supermarketId: UUID!, $storeId: UUID!,
      $price: Float!, $freshness: PriceFreshness!, $collectedAt: Timestamp!
    ) @auth(level: NO_ACCESS) {
      priceHistory_insert(data: {
        family: { id: $familyId }
        product: { id: $productId }
        supermarket: { id: $supermarketId }
        store: { id: $storeId }
        originUrl: "local://history"
        evidenceRef: "var/evidencias/history.json"
        modality: IN_STORE
        classification: STORE_CONFIRMED
        packagePrice: $price
        unitPrice: 0.0378
        packageQuantity: 500
        minQuantity: 1
        promotionKind: NONE
        freshness: $freshness
        collectedAt: $collectedAt
      })
    }`,
    {
      familyId: family.family_insert.id,
      productId: product.product_insert.id,
      supermarketId: supermarket.supermarket_insert.id,
      storeId: store.supermarketStore_insert.id,
      price: point.price,
      freshness: point.freshness,
      collectedAt: new Date(now - point.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
    },
  );
}

const listQuery = `query ListFamilyPriceHistory($familyId: UUID!, $since: Timestamp!) @auth(level: USER) {
  familyMembers(where: { family: { id: { eq: $familyId } }, user: { firebaseUid: { eq_expr: "auth.uid" } } }, limit: 1)
    @check(expr: "this.size() > 0", message: "Acesso negado à família.") { role }
  priceHistories(where: { family: { id: { eq: $familyId } }, collectedAt: { ge: $since } }, orderBy: { collectedAt: DESC }) {
    id packagePrice freshness collectedAt originUrl evidenceRef
  }
}`;

const w7 = await graphql(owner.idToken, listQuery, { familyId: family.family_insert.id, since: historyWindowSince(7, now) });
const w30 = await graphql(owner.idToken, listQuery, { familyId: family.family_insert.id, since: historyWindowSince(30, now) });
const w90 = await graphql(owner.idToken, listQuery, { familyId: family.family_insert.id, since: historyWindowSince(90, now) });
const denied = await graphql(outsider.idToken, listQuery, { familyId: family.family_insert.id, since: historyWindowSince(90, now) });

if (!w7.ok || w7.payload.data.priceHistories.length !== 1) throw new Error(`7d falhou: ${JSON.stringify(w7)}`);
if (!w30.ok || w30.payload.data.priceHistories.length !== 2) throw new Error(`30d falhou: ${JSON.stringify(w30)}`);
if (!w90.ok || w90.payload.data.priceHistories.length !== 3) throw new Error(`90d falhou: ${JSON.stringify(w90)}`);
if (denied.ok) throw new Error("usuário fora da família leu price_history");

console.log("price-history-ok");
