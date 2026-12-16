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
  email: `mercado-${Date.now()}@example.com`,
  password: `Local-${Date.now()}-Comprice`,
  returnSecureToken: true,
});
const idToken = signedUp.idToken;

await must(
  idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
  }`,
  { displayName: "Cadastro" },
);

const stamp = Date.now();
const network = await must(
  idToken,
  `mutation CreateSupermarket($name: String!, $officialUrl: String, $productUrl: String, $city: String, $state: String, $country: String)
    @auth(expr: "auth.uid != '' && vars.name != ''") {
    supermarket_insert(data: {
      name: $name
      officialUrl: $officialUrl
      productUrl: $productUrl
      city: $city
      state: $state
      country: $country
    })
  }`,
  {
    name: `Rede local ${stamp}`,
    officialUrl: "https://example.com",
    productUrl: "https://example.com/produtos",
    city: "Marília",
    state: "SP",
    country: "BR",
  },
);

const store = await must(
  idToken,
  `mutation CreateSupermarketStore($supermarketId: UUID!, $name: String!, $address: String, $postalCode: String, $city: String, $state: String, $country: String)
    @auth(level: USER) {
    query @redact {
      supermarkets(where: { id: { eq: $supermarketId } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Rede não encontrada.") { id }
    }
    supermarketStore_insert(data: {
      supermarket: { id: $supermarketId }
      name: $name
      address: $address
      postalCode: $postalCode
      city: $city
      state: $state
      country: $country
    })
  }`,
  {
    supermarketId: network.supermarket_insert.id,
    name: `Filial local ${stamp}`,
    address: "Rua de teste, 1",
    postalCode: "17500-000",
    city: "Marília",
    state: "SP",
    country: "BR",
  },
);

await must(
  idToken,
  `mutation CreateSupermarketStoreSource($storeId: UUID!, $url: String!, $kind: SourceKind!)
    @auth(expr: "auth.uid != '' && vars.url != ''") {
    query @redact {
      supermarketStores(where: { id: { eq: $storeId } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Filial não encontrada.") { id }
    }
    supermarketStoreSource_insert(data: {
      store: { id: $storeId }
      url: $url
      kind: $kind
      status: PENDING_VALIDATION
    })
  }`,
  {
    storeId: store.supermarketStore_insert.id,
    url: "https://example.com/precos",
    kind: "PAGE",
  },
);

await must(
  idToken,
  `mutation CreateSupermarketLocationConfig($storeId: UUID!, $city: String, $state: String, $country: String, $notes: String)
    @auth(level: USER) {
    query @redact {
      supermarketStores(where: { id: { eq: $storeId } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Filial não encontrada.") { id }
    }
    supermarketLocationConfig_insert(data: {
      store: { id: $storeId }
      city: $city
      state: $state
      country: $country
      notes: $notes
    })
  }`,
  {
    storeId: store.supermarketStore_insert.id,
    city: "Marília",
    state: "SP",
    country: "BR",
    notes: "CEP sozinho não prova a filial.",
  },
);

const detail = await must(
  idToken,
  `query SupermarketDetail($supermarketId: UUID!) @auth(level: USER) {
    supermarkets(where: { id: { eq: $supermarketId } }, limit: 1) {
      id
      name
      supermarketStores_on_supermarket(limit: 50) {
        id
        name
        supermarketStoreSources_on_store(limit: 20) {
          url
          status
        }
        supermarketLocationConfig_on_store { city }
      }
    }
  }`,
  { supermarketId: network.supermarket_insert.id },
);

const saved = detail.supermarkets[0];
const savedStore = saved?.supermarketStores_on_supermarket?.[0];
const savedSource = savedStore?.supermarketStoreSources_on_store?.[0];
if (!saved || saved.id === savedStore?.id) {
  throw new Error("rede e filial precisam ser registros distintos");
}
if (savedSource?.status !== "PENDING_VALIDATION") {
  throw new Error(`fonte nasceu ${savedSource?.status}`);
}
if (savedSource.status === "ACTIVE") {
  throw new Error("a URL cadastrada não pode nascer ativa");
}

const missing = await graphql(
  idToken,
  `mutation CreateSupermarketStore($supermarketId: UUID!, $name: String!) @auth(level: USER) {
    query @redact {
      supermarkets(where: { id: { eq: $supermarketId } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Rede não encontrada.") { id }
    }
    supermarketStore_insert(data: { supermarket: { id: $supermarketId }, name: $name })
  }`,
  { supermarketId: "00000000-0000-4000-8000-000000000000", name: "Filial sem rede" },
);
if (missing.ok) {
  throw new Error("filial sem rede não pode ser gravada");
}

console.log("supermarket-register-ok");
