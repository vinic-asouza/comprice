import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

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

async function serverGraphql(query, variables) {
  const response = await fetch(dataConnectUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer owner",
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length) {
    throw new Error(JSON.stringify(payload.errors ?? payload));
  }
  return payload.data;
}

async function must(idToken, query, variables) {
  const result = await graphql(idToken, query, variables);
  if (!result.ok) {
    throw new Error(JSON.stringify(result.payload.errors ?? result.payload));
  }
  return result.payload.data;
}

async function signUp(prefix) {
  return authPost("accounts:signUp", {
    email: `${prefix}-${Date.now()}@example.com`,
    password: `Local-${Date.now()}-Comprice`,
    returnSecureToken: true,
  });
}

async function grant(email) {
  const data = await serverGraphql(
    `mutation GrantSystemAdmin($email: String!) @auth(level: NO_ACCESS) {
      user_updateMany(where: { email: { eq: $email } }, data: { systemAdmin: true })
    }`,
    { email },
  );
  if (data.user_updateMany !== 1) {
    throw new Error("não promoveu o administrador do sistema");
  }
}

const admin = await signUp("coleta");
const common = await signUp("membro");

await must(
  admin.idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
  }`,
  { displayName: "Coleta" },
);
await must(
  common.idToken,
  `mutation EnsureCurrentUser($displayName: String) @auth(level: USER) {
    user_insert(data: { firebaseUid_expr: "auth.uid", email_expr: "auth.token.email", displayName: $displayName })
  }`,
  { displayName: "Membro" },
);
await grant(admin.email);

const stamp = Date.now();
const network = await must(
  admin.idToken,
  `mutation CreateSupermarket($name: String!, $city: String, $state: String, $country: String)
    @auth(expr: "auth.uid != '' && vars.name != ''") @transaction {
    query @redact {
      users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
        @check(expr: "this.size() > 0", message: "Só o administrador do sistema cadastra a rede.") { id }
    }
    supermarket_insert(data: { name: $name, city: $city, state: $state, country: $country })
  }`,
  { name: `Rede coleta ${stamp}`, city: "Marília", state: "SP", country: "BR" },
);

async function createStore(name) {
  return must(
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
      name,
      address: "Rua de teste, 1",
      postalCode: "17500-000",
      city: "Marília",
      state: "SP",
      country: "BR",
    },
  );
}

const storeOk = await createStore(`Filial sucesso ${stamp}`);
const storeFail = await createStore(`Filial falha ${stamp}`);

const configOk = await serverGraphql(
  `mutation CreateCollectorConfig($supermarketId: UUID!, $collectorKey: String!, $timeoutMs: Int, $maxAttempts: Int, $concurrency: Int) @auth(level: NO_ACCESS) {
    collectorConfig_insert(data: {
      supermarket: { id: $supermarketId }
      collectorKey: $collectorKey
      timeoutMs: $timeoutMs
      maxAttempts: $maxAttempts
      concurrency: $concurrency
    })
  }`,
  {
    supermarketId: network.supermarket_insert.id,
    collectorKey: `example-success-${stamp}`,
    timeoutMs: 5000,
    maxAttempts: 3,
    concurrency: 2,
  },
);

const configFail = await serverGraphql(
  `mutation CreateCollectorConfig($supermarketId: UUID!, $collectorKey: String!, $timeoutMs: Int, $maxAttempts: Int, $concurrency: Int) @auth(level: NO_ACCESS) {
    collectorConfig_insert(data: {
      supermarket: { id: $supermarketId }
      collectorKey: $collectorKey
      timeoutMs: $timeoutMs
      maxAttempts: $maxAttempts
      concurrency: $concurrency
    })
  }`,
  {
    supermarketId: network.supermarket_insert.id,
    collectorKey: `example-fail-${stamp}`,
    timeoutMs: 5000,
    maxAttempts: 3,
    concurrency: 2,
  },
);

async function enqueue(storeId, configId, collectorKey, suffix) {
  return serverGraphql(
    `mutation EnqueueCollectorExecution(
      $supermarketId: UUID!
      $storeId: UUID!
      $configId: UUID
      $collectorKey: String!
      $idempotencyKey: String!
    ) @auth(level: NO_ACCESS) {
      collectorExecution_insert(data: {
        supermarket: { id: $supermarketId }
        store: { id: $storeId }
        config: { id: $configId }
        collectorKey: $collectorKey
        idempotencyKey: $idempotencyKey
        status: PENDING
        attemptCount: 0
      })
    }`,
    {
      supermarketId: network.supermarket_insert.id,
      storeId,
      configId,
      collectorKey,
      idempotencyKey: `${suffix}-${stamp}`,
    },
  );
}

const queuedOk = await enqueue(
  storeOk.supermarketStore_insert.id,
  configOk.collectorConfig_insert.id,
  "example-success",
  "ok",
);
const queuedFail = await enqueue(
  storeFail.supermarketStore_insert.id,
  configFail.collectorConfig_insert.id,
  "example-fail",
  "fail",
);

const worker = spawnSync(process.execPath, ["workers/collectors/src/index.js", "--once"], {
  cwd: process.cwd(),
  encoding: "utf8",
  env: { ...process.env, WORKER_ONCE: "1" },
});
if (worker.status !== 0) {
  throw new Error(worker.stderr || worker.stdout || "worker falhou");
}

const detailOk = await must(
  admin.idToken,
  `query CollectorExecutionDetail($executionId: UUID!) @auth(level: USER) {
    users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
      @check(expr: "this.size() > 0", message: "Só o administrador do sistema consulta a execução.") { id }
    collectorExecutions(where: { id: { eq: $executionId } }, limit: 1) {
      id
      status
      classification
      attemptCount
      collectorEvidence_on_execution { fileRef }
      collectorExecutionLogs_on_execution(limit: 20) { message }
    }
  }`,
  { executionId: queuedOk.collectorExecution_insert.id },
);

const detailFail = await must(
  admin.idToken,
  `query CollectorExecutionDetail($executionId: UUID!) @auth(level: USER) {
    users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
      @check(expr: "this.size() > 0", message: "Só o administrador do sistema consulta a execução.") { id }
    collectorExecutions(where: { id: { eq: $executionId } }, limit: 1) {
      id
      status
      attemptCount
      failureReason
      collectorEvidence_on_execution { fileRef }
    }
  }`,
  { executionId: queuedFail.collectorExecution_insert.id },
);

const success = detailOk.collectorExecutions[0];
const failure = detailFail.collectorExecutions[0];
if (success?.status !== "SUCCEEDED" || success.classification !== "STORE_CONFIRMED") {
  throw new Error(`sucesso inesperado: ${JSON.stringify(success)}`);
}
const evidencePath = join(process.cwd(), success.collectorEvidence_on_execution.fileRef);
if (!existsSync(evidencePath)) {
  throw new Error("evidência local ausente");
}
const evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
if (evidence.executionId !== success.id || evidence.classification !== "STORE_CONFIRMED") {
  throw new Error("evidência sem rastreio da execução");
}
if (!["FAILED", "TIMED_OUT"].includes(failure?.status)) {
  throw new Error(`falha inesperada: ${JSON.stringify(failure)}`);
}
if (failure.attemptCount !== 3) {
  throw new Error(`retry não esgotou: ${failure.attemptCount}`);
}

const denied = await graphql(
  common.idToken,
  `query ListCollectorExecutions @auth(level: USER) {
    users(where: { firebaseUid: { eq_expr: "auth.uid" }, systemAdmin: { eq: true } }, limit: 1)
      @check(expr: "this.size() > 0", message: "Só o administrador do sistema consulta as execuções.") { id }
    collectorExecutions(limit: 50, orderBy: { createdAt: DESC }) { id }
  }`,
);
if (denied.ok) {
  throw new Error("membro comum não pode listar execuções");
}

const replay = spawnSync(process.execPath, ["workers/collectors/src/index.js", "--once"], {
  cwd: process.cwd(),
  encoding: "utf8",
  env: { ...process.env, WORKER_ONCE: "1" },
});
if (replay.status !== 0) {
  throw new Error(replay.stderr || replay.stdout || "replay do worker falhou");
}

const afterReplay = await serverGraphql(
  `query CollectorExecutionByIdempotency($idempotencyKey: String!) @auth(level: NO_ACCESS) {
    collectorExecutions(where: { idempotencyKey: { eq: $idempotencyKey } }, limit: 1) {
      id
      status
      collectorEvidence_on_execution { id fileRef }
    }
  }`,
  { idempotencyKey: `ok-${stamp}` },
);
if (afterReplay.collectorExecutions[0]?.id !== success.id) {
  throw new Error("idempotência duplicou a execução");
}

console.log("collection-platform-ok");
