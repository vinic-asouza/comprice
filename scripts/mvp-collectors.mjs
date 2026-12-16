import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { classifyLocation, rankingBucket } from "../workers/collectors/src/core/location-validator.js";
import { collectFromProfile } from "../workers/collectors/src/core/mvp-collect.js";

const profileFile = process.env.MVP_COLLECTORS_FILE ?? join(process.cwd(), "var/mvp-coletores.json");
if (!existsSync(profileFile)) {
  throw new Error("mapa local dos coletores ausente");
}

const keys = ["mvp-1", "mvp-2", "mvp-3"];
const results = [];
for (const key of keys) {
  try {
    const raw = await collectFromProfile(key, {
      store: { name: "Filial local", address: "Rua local, 1", city: "Marília", state: "SP" },
    });
    const classification = classifyLocation({
      modality: raw.modality,
      store: { name: "Filial local", address: "Rua local, 1", city: "Marília", state: "SP" },
      locationEvidence: raw.locationEvidence,
    });
    results.push({
      key,
      ok: true,
      modality: raw.modality,
      classification,
      ranking: rankingBucket(classification),
      originUrl: raw.originUrl,
      packagePrice: raw.packagePrice,
    });
  } catch (error) {
    results.push({
      key,
      ok: false,
      failureReason: error instanceof Error ? error.message : String(error),
    });
  }
}

const ranked = results.filter((item) => item.ok && item.ranking === "principal");
if (ranked.length > 0) {
  throw new Error("preço sem filial confirmada entrou no ranking principal");
}

const dataConnectUrl =
  "http://127.0.0.1:9399/v1/projects/demo-comprice/locations/us-central1/services/comprice:executeGraphql";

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

const stamp = Date.now();
const supermarket = await serverGraphql(
  `mutation CreateCollectorNetwork($name: String!) @auth(level: NO_ACCESS) {
    supermarket_insert(data: { name: $name, city: "Marília", state: "SP", country: "BR" })
  }`,
  { name: `Rede local ${stamp}` },
);

async function createStore(name) {
  return serverGraphql(
    `mutation CreateCollectorStore($supermarketId: UUID!, $name: String!) @auth(level: NO_ACCESS) {
      supermarketStore_insert(data: {
        supermarket: { id: $supermarketId }
        name: $name
        address: "Rua local, 1"
        city: "Marília"
        state: "SP"
        country: "BR"
      })
    }`,
    { supermarketId: supermarket.supermarket_insert.id, name },
  );
}

const queued = [];
for (const key of keys) {
  const store = await createStore(`Filial ${key} ${stamp}`);
  const config = await serverGraphql(
    `mutation CreateCollectorConfig($supermarketId: UUID!, $collectorKey: String!) @auth(level: NO_ACCESS) {
      collectorConfig_insert(data: {
        supermarket: { id: $supermarketId }
        collectorKey: $collectorKey
        timeoutMs: 45000
        maxAttempts: 1
        concurrency: 2
      })
    }`,
    { supermarketId: supermarket.supermarket_insert.id, collectorKey: `${key}-${stamp}` },
  );
  const execution = await serverGraphql(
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
      supermarketId: supermarket.supermarket_insert.id,
      storeId: store.supermarketStore_insert.id,
      configId: config.collectorConfig_insert.id,
      collectorKey: key,
      idempotencyKey: `${key}-${stamp}`,
    },
  );
  queued.push({ key, id: execution.collectorExecution_insert.id });
}

const failStore = await createStore(`Filial falha ${stamp}`);
const failConfig = await serverGraphql(
  `mutation CreateCollectorConfig($supermarketId: UUID!, $collectorKey: String!) @auth(level: NO_ACCESS) {
    collectorConfig_insert(data: {
      supermarket: { id: $supermarketId }
      collectorKey: $collectorKey
      timeoutMs: 5000
      maxAttempts: 1
      concurrency: 2
    })
  }`,
  { supermarketId: supermarket.supermarket_insert.id, collectorKey: `example-fail-${stamp}` },
);
const failQueued = await serverGraphql(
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
    supermarketId: supermarket.supermarket_insert.id,
    storeId: failStore.supermarketStore_insert.id,
    configId: failConfig.collectorConfig_insert.id,
    collectorKey: "example-fail",
    idempotencyKey: `fail-${stamp}`,
  },
);

const worker = spawnSync(process.execPath, ["workers/collectors/src/index.js", "--once"], {
  cwd: process.cwd(),
  encoding: "utf8",
  env: { ...process.env, WORKER_ONCE: "1", MVP_COLLECTORS_FILE: profileFile },
});
if (worker.status !== 0) {
  throw new Error(worker.stderr || worker.stdout || "worker falhou");
}

const details = [];
for (const item of queued) {
  const data = await serverGraphql(
    `query CollectorExecutionRuntime($executionId: UUID!) @auth(level: NO_ACCESS) {
      collectorExecutions(where: { id: { eq: $executionId } }, limit: 1) {
        id
        status
        classification
        modality
        collectorEvidence_on_execution { fileRef }
      }
    }`,
    { executionId: item.id },
  );
  details.push({ key: item.key, ...data.collectorExecutions[0] });
}

const failDetail = await serverGraphql(
  `query CollectorExecutionRuntime($executionId: UUID!) @auth(level: NO_ACCESS) {
    collectorExecutions(where: { id: { eq: $executionId } }, limit: 1) {
      id
      status
    }
  }`,
  { executionId: failQueued.collectorExecution_insert.id },
);

const succeeded = details.filter((item) => item.status === "SUCCEEDED");
if (succeeded.length === 0) {
  throw new Error(`nenhum coletor concluiu: ${JSON.stringify(details)}`);
}
for (const item of succeeded) {
  if (item.classification === "STORE_CONFIRMED" && item.modality !== "IN_STORE") {
    throw new Error("delivery ou modalidade indefinida entrou como loja confirmada");
  }
  const evidencePath = join(process.cwd(), item.collectorEvidence_on_execution.fileRef);
  if (!existsSync(evidencePath)) {
    throw new Error("evidência local ausente");
  }
  const evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
  if (evidence.ranking === "principal" && evidence.classification !== "STORE_CONFIRMED") {
    throw new Error("ranking principal recebeu preço sem filial confirmada");
  }
}
if (!["FAILED", "TIMED_OUT"].includes(failDetail.collectorExecutions[0]?.status)) {
  throw new Error("a falha isolada não foi registrada");
}

console.log(JSON.stringify({ probe: results, executions: details, isolatedFailure: failDetail.collectorExecutions[0] }));
console.log("mvp-collectors-ok");
