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

async function signUp(prefix) {
  const signedUp = await authPost("accounts:signUp", {
    email: `${prefix}-${Date.now()}@example.com`,
    password: `Local-${Date.now()}-Comprice`,
    returnSecureToken: true,
  });
  return signedUp;
}

async function grant(email) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer owner",
    },
    body: JSON.stringify({
      query: `mutation GrantSystemAdmin($email: String!) @auth(level: NO_ACCESS) {
        user_updateMany(where: { email: { eq: $email } }, data: { systemAdmin: true })
      }`,
      variables: { email },
    }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length || payload.data?.user_updateMany !== 1) {
    throw new Error(JSON.stringify(payload.errors ?? payload));
  }
}

const admin = await signUp("mercado");
const common = await signUp("comum");

await must(
  admin.idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
  }`,
  { displayName: "Cadastro" },
);
await must(
  common.idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
  }`,
  { displayName: "Comum" },
);

const denied = await graphql(
  common.idToken,
  `mutation CreateSupermarket($name: String!) @auth(expr: "auth.uid != '' && vars.name != ''") @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema cadastra a rede.") { id }
    }
    supermarket_insert(data: { name: $name })
  }`,
  { name: "Rede comum" },
);
if (denied.ok) {
  throw new Error("conta comum não pode cadastrar rede");
}

await grant(admin.email);

const stamp = Date.now();
const network = await must(
  admin.idToken,
  `mutation CreateSupermarket($name: String!, $officialUrl: String, $productUrl: String, $city: String, $state: String, $country: String)
    @auth(expr: "auth.uid != '' && vars.name != ''") @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema cadastra a rede.") { id }
    }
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
  admin.idToken,
  `mutation CreateSupermarketStore($supermarketId: UUID!, $name: String!, $address: String, $postalCode: String, $city: String, $state: String, $country: String)
    @auth(expr: "auth.uid != '' && vars.name != ''") @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema cadastra a filial.") { id }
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

const source = await must(
  admin.idToken,
  `mutation CreateSupermarketStoreSource($storeId: UUID!, $url: String!, $kind: SourceKind!)
    @auth(expr: "auth.uid != '' && vars.url != ''") @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema cadastra a fonte.") { id }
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
  admin.idToken,
  `mutation CreateSupermarketLocationConfig($storeId: UUID!, $city: String, $state: String, $country: String, $notes: String)
    @auth(level: USER) @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema grava a localização.") { id }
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
  admin.idToken,
  `query SupermarketDetail($supermarketId: UUID!) @auth(level: USER) {
    users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
      @check(expr: "this.size() > 0", message: "Só o administrador do sistema consulta supermercados.") { id }
    supermarkets(where: { id: { eq: $supermarketId } }, limit: 1) {
      id
      name
      supermarketStores_on_supermarket(limit: 50) {
        id
        name
        supermarketStoreSources_on_store(limit: 20) {
          id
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

await must(
  admin.idToken,
  `mutation UpdateSupermarketStoreSourceStatus($sourceId: UUID!, $status: IntegrationStatus!)
    @auth(level: USER) @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0 && vars.status != 'ACTIVE'", message: "Só o administrador do sistema altera a fonte, e ACTIVE exige teste.") { id }
      supermarketStoreSources(where: { id: { eq: $sourceId } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Fonte não encontrada.") { id }
    }
    supermarketStoreSource_update(id: $sourceId, data: { status: $status })
  }`,
  { sourceId: savedSource.id, status: "DISCOVERING" },
);

const active = await graphql(
  admin.idToken,
  `mutation UpdateSupermarketStoreSourceStatus($sourceId: UUID!, $status: IntegrationStatus!)
    @auth(level: USER) @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0 && vars.status != 'ACTIVE'", message: "Só o administrador do sistema altera a fonte, e ACTIVE exige teste.") { id }
      supermarketStoreSources(where: { id: { eq: $sourceId } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Fonte não encontrada.") { id }
    }
    supermarketStoreSource_update(id: $sourceId, data: { status: $status })
  }`,
  { sourceId: savedSource.id, status: "ACTIVE" },
);
if (active.ok) {
  throw new Error("ACTIVE não pode ser gravado neste corte");
}

const missing = await graphql(
  admin.idToken,
  `mutation CreateSupermarketStore($supermarketId: UUID!, $name: String!)
    @auth(expr: "auth.uid != '' && vars.name != ''") @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema cadastra a filial.") { id }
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
