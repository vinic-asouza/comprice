import { spawnSync } from "node:child_process";
import { compareSearchResults } from "../workers/collectors/src/core/comparison-engine.js";
import { dispatchPriceSearch } from "../workers/collectors/src/core/search-dispatcher.js";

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

async function serverGraphql(query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length) {
    throw new Error(JSON.stringify(payload.errors ?? payload));
  }
  return payload.data;
}

const stamp = Date.now();
const owner = await authPost("accounts:signUp", {
  email: `pesquisa-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});
const outsider = await authPost("accounts:signUp", {
  email: `fora-${stamp}@example.com`,
  password: `Local-${stamp}-Comprice`,
  returnSecureToken: true,
});

for (const [token, name] of [
  [owner.idToken, "Pesquisa"],
  [outsider.idToken, "Fora"],
]) {
  await must(
    token,
    `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
      user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
    }`,
    { displayName: name },
  );
}

const family = await serverGraphql(
  `mutation SeedFamily($name: String!) @auth(level: NO_ACCESS) { family_insert(data: { name: $name }) }`,
  { name: `Família pesquisa ${stamp}` },
);
const ownerUser = await serverGraphql(
  `query FindOwner($email: String!) @auth(level: NO_ACCESS) { users(where: { email: { eq: $email } }, limit: 1) { id } }`,
  { email: owner.email },
);
await serverGraphql(
  `mutation SeedMember($familyId: UUID!, $userId: UUID!) @auth(level: NO_ACCESS) {
    familyMember_insert(data: { family: { id: $familyId }, user: { id: $userId }, role: ADMIN })
  }`,
  { familyId: family.family_insert.id, userId: ownerUser.users[0].id },
);

const brand = await serverGraphql(
  `mutation SeedBrand($name: String!) @auth(level: NO_ACCESS) { brand_insert(data: { name: $name }) }`,
  { name: `Marca ${stamp}` },
);
const category = await serverGraphql(
  `mutation SeedCategory($name: String!) @auth(level: NO_ACCESS) { category_insert(data: { name: $name }) }`,
  { name: `Categoria ${stamp}` },
);
const product = await serverGraphql(
  `mutation SeedProduct($name: String!, $brandId: UUID!, $categoryId: UUID!) @auth(level: NO_ACCESS) {
    product_insert(data: { name: $name, brand: { id: $brandId }, category: { id: $categoryId }, status: ACTIVE })
  }`,
  { name: `Arroz ${stamp}`, brandId: brand.brand_insert.id, categoryId: category.category_insert.id },
);
const list = await serverGraphql(
  `mutation SeedList($familyId: UUID!, $name: String!) @auth(level: NO_ACCESS) {
    shoppingList_insert(data: { family: { id: $familyId }, name: $name })
  }`,
  { familyId: family.family_insert.id, name: `Lista ${stamp}` },
);
const listItem = await serverGraphql(
  `mutation SeedItem($listId: UUID!, $productId: UUID!) @auth(level: NO_ACCESS) {
    shoppingListItem_insert(data: {
      list: { id: $listId }
      product: { id: $productId }
      quantity: 2000
      packagesNeeded: 2
      targetCost: 20.0
    })
  }`,
  { listId: list.shoppingList_insert.id, productId: product.product_insert.id },
);

const supermarket = await serverGraphql(
  `mutation SeedSup($name: String!) @auth(level: NO_ACCESS) {
    supermarket_insert(data: { name: $name, city: "Marília", state: "SP", country: "BR" })
  }`,
  { name: `Rede pesquisa ${stamp}` },
);
const store = await serverGraphql(
  `mutation SeedStore($supermarketId: UUID!, $name: String!) @auth(level: NO_ACCESS) {
    supermarketStore_insert(data: {
      supermarket: { id: $supermarketId }
      name: $name
      address: "Rua local, 10"
      city: "Marília"
      state: "SP"
      country: "BR"
    })
  }`,
  { supermarketId: supermarket.supermarket_insert.id, name: `Filial ${stamp}` },
);

const created = await must(
  owner.idToken,
  `mutation CreatePriceSearch($familyId: UUID!, $listId: UUID!, $userId: UUID!, $respectPreferredBrand: Boolean, $allowAlternatives: Boolean) @auth(level: USER) @transaction {
    query @redact {
      familyMembers(where: { family: { id: { eq: $familyId } }, user: { id: { eq: $userId }, firebaseUid: { eq_expr: "auth.uid" } } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Acesso negado à família.") { role }
      shoppingLists(where: { id: { eq: $listId }, family: { id: { eq: $familyId } } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Lista não pertence à família.") { id }
    }
    priceSearch_insert(data: {
      family: { id: $familyId }
      list: { id: $listId }
      requestedBy: { id: $userId }
      status: PENDING
      respectPreferredBrand: $respectPreferredBrand
      allowAlternatives: $allowAlternatives
    })
  }`,
  {
    familyId: family.family_insert.id,
    listId: list.shoppingList_insert.id,
    userId: ownerUser.users[0].id,
    respectPreferredBrand: true,
    allowAlternatives: true,
  },
);
const searchId = created.priceSearch_insert.id;

await must(
  owner.idToken,
  `mutation AddPriceSearchStore($familyId: UUID!, $searchId: UUID!, $supermarketId: UUID!, $storeId: UUID!, $collectorKey: String!)
    @auth(expr: "auth.uid != '' && vars.collectorKey != ''") @transaction {
    query @redact {
      familyMembers(where: { family: { id: { eq: $familyId } }, user: { firebaseUid: { eq_expr: "auth.uid" } } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Acesso negado à família.") { role }
      priceSearches(where: { id: { eq: $searchId }, family: { id: { eq: $familyId } } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Pesquisa não pertence à família.") { id }
    }
    priceSearchStore_insert(data: {
      search: { id: $searchId }
      supermarket: { id: $supermarketId }
      store: { id: $storeId }
      collectorKey: $collectorKey
      status: PENDING
    })
  }`,
  {
    familyId: family.family_insert.id,
    searchId,
    supermarketId: supermarket.supermarket_insert.id,
    storeId: store.supermarketStore_insert.id,
    collectorKey: "example-success",
  },
);

const dispatch = await dispatchPriceSearch(searchId);
if (dispatch.dispatched.length !== 1) {
  throw new Error("não distribuiu a execução por filial");
}

const worker = spawnSync(process.execPath, ["workers/collectors/src/index.js", "--once"], {
  cwd: process.cwd(),
  encoding: "utf8",
  env: { ...process.env, WORKER_ONCE: "1" },
});
if (worker.status !== 0) {
  throw new Error(worker.stderr || worker.stdout || "worker falhou");
}

const validation = await serverGraphql(
  `mutation SaveLocationValidation(
    $searchId: UUID!, $storeId: UUID!, $executionId: UUID, $modality: CollectionModality!,
    $classification: LocationClassification!, $storeConfirmed: Boolean!, $evidenceRef: String
  ) @auth(level: NO_ACCESS) {
    locationValidation_insert(data: {
      search: { id: $searchId }
      store: { id: $storeId }
      execution: { id: $executionId }
      modality: $modality
      classification: $classification
      storeConfirmed: $storeConfirmed
      evidenceRef: $evidenceRef
    })
  }`,
  {
    searchId,
    storeId: store.supermarketStore_insert.id,
    executionId: dispatch.dispatched[0].executionId,
    modality: "IN_STORE",
    classification: "STORE_CONFIRMED",
    storeConfirmed: true,
    evidenceRef: `var/evidencias/${dispatch.dispatched[0].executionId}.json`,
  },
);

await serverGraphql(
  `mutation SavePriceSearchResult(
    $searchId: UUID!, $listItemId: UUID, $productId: UUID!, $supermarketId: UUID!, $storeId: UUID!,
    $executionId: UUID, $locationValidationId: UUID!, $originUrl: String!, $evidenceRef: String!,
    $collectedAt: Timestamp!
  ) @auth(level: NO_ACCESS) {
    priceSearchResult_insert(data: {
      search: { id: $searchId }
      listItem: { id: $listItemId }
      product: { id: $productId }
      supermarket: { id: $supermarketId }
      store: { id: $storeId }
      execution: { id: $executionId }
      locationValidation: { id: $locationValidationId }
      matchKind: EXACT
      originUrl: $originUrl
      evidenceRef: $evidenceRef
      modality: IN_STORE
      classification: STORE_CONFIRMED
      packagePrice: 10.90
      unitPrice: 0.0109
      packageQuantity: 1000
      minQuantity: 1
      promotionKind: NONE
      collectedAt: $collectedAt
    })
  }`,
  {
    searchId,
    listItemId: listItem.shoppingListItem_insert.id,
    productId: product.product_insert.id,
    supermarketId: supermarket.supermarket_insert.id,
    storeId: store.supermarketStore_insert.id,
    executionId: dispatch.dispatched[0].executionId,
    locationValidationId: validation.locationValidation_insert.id,
    originUrl: "local://example-success",
    evidenceRef: `var/evidencias/${dispatch.dispatched[0].executionId}.json`,
    collectedAt: new Date().toISOString(),
  },
);

const denied = await graphql(
  outsider.idToken,
  `query ListFamilyPriceSearches($familyId: UUID!) @auth(level: USER) {
    familyMembers(where: { family: { id: { eq: $familyId } }, user: { firebaseUid: { eq_expr: "auth.uid" } } }, limit: 1)
      @check(expr: "this.size() > 0", message: "Acesso negado à família.") { role }
    priceSearches(where: { family: { id: { eq: $familyId } } }, limit: 10) { id }
  }`,
  { familyId: family.family_insert.id },
);
if (denied.ok) {
  throw new Error("usuário fora da família conseguiu ler a pesquisa");
}

const comparison = compareSearchResults({
  items: [{ id: listItem.shoppingListItem_insert.id, productId: product.product_insert.id, quantity: 2000, packageQuantity: 1000 }],
  results: [
    {
      id: "persisted",
      listItemId: listItem.shoppingListItem_insert.id,
      productId: product.product_insert.id,
      supermarketId: supermarket.supermarket_insert.id,
      storeId: store.supermarketStore_insert.id,
      originUrl: "local://example-success",
      evidenceRef: `var/evidencias/${dispatch.dispatched[0].executionId}.json`,
      modality: "IN_STORE",
      classification: "STORE_CONFIRMED",
      packagePrice: "10.90",
      packageQuantity: "1000",
    },
  ],
});
if (comparison.byStore[0]?.totalCost !== "21.80") {
  throw new Error(`total inesperado: ${JSON.stringify(comparison.byStore)}`);
}

console.log("search-comparison-ok");
