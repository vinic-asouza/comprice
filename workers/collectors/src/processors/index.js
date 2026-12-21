import { getCollector } from "../core/collector-factory.js";
import { serverGraphql } from "../core/dataconnect.js";
import { writeEvidence } from "../core/evidence-store.js";
import { logStructuredEvent } from "../core/local-logger.js";
import { classifyLocation, rankingBucket } from "../core/location-validator.js";
import { normalizePrice } from "../core/price-normalizer.js";

const DEFAULTS = { timeoutMs: 30000, maxAttempts: 3, concurrency: 2 };

const PENDING_QUERY = `
  query ListPendingCollectorExecutions($limit: Int!) @auth(level: NO_ACCESS) {
    collectorExecutions(
      where: { status: { in: [PENDING, RETRY] } }
      limit: $limit
      orderBy: { createdAt: ASC }
    ) {
      id
      searchId
      collectorKey
      status
      attemptCount
      idempotencyKey
      supermarket { id name city state }
      store { id name address postalCode city state country }
      config { id timeoutMs maxAttempts concurrency enabled collectorKey }
    }
  }
`;

const RUNTIME_QUERY = `
  query CollectorExecutionRuntime($executionId: UUID!) @auth(level: NO_ACCESS) {
    collectorExecutions(where: { id: { eq: $executionId } }, limit: 1) {
      id
      searchId
      collectorKey
      status
      attemptCount
      idempotencyKey
      classification
      supermarket { id name city state }
      store { id name address postalCode city state country }
      config { id timeoutMs maxAttempts concurrency enabled collectorKey }
      collectorEvidence_on_execution { id fileRef }
    }
  }
`;

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout da coleta")), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function log(executionId, level, message) {
  await serverGraphql(
    `mutation AppendCollectorExecutionLog($executionId: UUID!, $level: String!, $message: String!) @auth(level: NO_ACCESS) {
      collectorExecutionLog_insert(data: { execution: { id: $executionId }, level: $level, message: $message })
    }`,
    { executionId, level, message },
  );
}

async function loadExecution(executionId) {
  const data = await serverGraphql(RUNTIME_QUERY, { executionId });
  return data.collectorExecutions[0] ?? null;
}

export async function processExecution(executionId) {
  const current = await loadExecution(executionId);
  if (!current) {
    throw new Error("execução não encontrada");
  }
  if (current.status === "SUCCEEDED") {
    return { id: current.id, status: "SUCCEEDED", skipped: true };
  }

  const claimed = await serverGraphql(
    `mutation ClaimCollectorExecution($executionId: UUID!) @auth(level: NO_ACCESS) {
      collectorExecution_updateMany(
        where: { id: { eq: $executionId }, status: { in: [PENDING, RETRY] } }
        data: { status: RUNNING, startedAt_expr: "request.time" }
      )
    }`,
    { executionId },
  );
  if (claimed.collectorExecution_updateMany !== 1) {
    const latest = await loadExecution(executionId);
    return { id: executionId, status: latest?.status ?? "UNKNOWN", skipped: true };
  }

  const config = current.config ?? DEFAULTS;
  const timeoutMs = config.timeoutMs ?? DEFAULTS.timeoutMs;
  const maxAttempts = config.maxAttempts ?? DEFAULTS.maxAttempts;
  const attemptCount = (current.attemptCount ?? 0) + 1;
  await serverGraphql(
    `mutation IncrementCollectorAttempt($executionId: UUID!, $attemptCount: Int!) @auth(level: NO_ACCESS) {
      collectorExecution_update(id: $executionId, data: { attemptCount: $attemptCount })
    }`,
    { executionId, attemptCount },
  );
  await log(executionId, "info", `tentativa ${attemptCount} de ${maxAttempts}`);
  logStructuredEvent("collector.attempt", {
    level: "info",
    searchId: current.searchId,
    executionId,
    collectorKey: current.collectorKey,
    storeId: current.store?.id ?? null,
    attemptCount,
    maxAttempts,
    status: "RUNNING",
  });

  try {
    if (config.enabled === false) {
      throw new Error("coletor desabilitado");
    }
    const collector = getCollector(current.collectorKey);
    const raw = await withTimeout(
      collector.collect({
        searchId: current.searchId,
        executionId: current.id,
        supermarket: current.supermarket,
        store: current.store,
      }),
      timeoutMs,
    );
    const classification = classifyLocation({
      modality: raw.modality,
      store: current.store,
      locationEvidence: raw.locationEvidence,
    });
    const price = normalizePrice(raw);
    const evidencePayload = {
      executionId: current.id,
      searchId: current.searchId,
      supermarketId: current.supermarket.id,
      storeId: current.store.id,
      originUrl: raw.originUrl,
      collectedAt: raw.collectedAt,
      method: raw.method,
      modality: raw.modality,
      classification,
      ranking: rankingBucket(classification),
      locationEvidence: raw.locationEvidence,
      rawData: raw.rawData,
      normalized: price,
    };
    const fileRef = writeEvidence(current.id, evidencePayload);
    await serverGraphql(
      `mutation SaveCollectorEvidence($executionId: UUID!, $fileRef: String!, $originUrl: String, $method: String) @auth(level: NO_ACCESS) {
        collectorEvidence_insert(data: {
          execution: { id: $executionId }
          fileRef: $fileRef
          originUrl: $originUrl
          method: $method
        })
      }`,
      {
        executionId,
        fileRef,
        originUrl: raw.originUrl,
        method: raw.method,
      },
    );
    await serverGraphql(
      `mutation CompleteCollectorExecution(
        $executionId: UUID!
        $originUrl: String
        $method: String
        $modality: CollectionModality
        $classification: LocationClassification
        $packagePrice: Float
        $unitPrice: Float
        $collectedAt: Timestamp
      ) @auth(level: NO_ACCESS) {
        collectorExecution_update(id: $executionId, data: {
          status: SUCCEEDED
          originUrl: $originUrl
          method: $method
          modality: $modality
          classification: $classification
          packagePrice: $packagePrice
          unitPrice: $unitPrice
          collectedAt: $collectedAt
          finishedAt_expr: "request.time"
          failureReason: null
        })
      }`,
      {
        executionId,
        originUrl: raw.originUrl,
        method: raw.method,
        modality: raw.modality,
        classification,
        packagePrice: Number(price.packagePrice),
        unitPrice: Number(price.unitPrice),
        collectedAt: raw.collectedAt,
      },
    );
    await log(executionId, "info", `coleta concluída com ${classification}`);
    logStructuredEvent("collector.succeeded", {
      level: "info",
      searchId: current.searchId,
      executionId,
      collectorKey: current.collectorKey,
      storeId: current.store?.id ?? null,
      status: "SUCCEEDED",
      classification,
      evidenceRef: fileRef,
    });
    return { id: executionId, status: "SUCCEEDED", classification, fileRef };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const timedOut = reason.includes("timeout");
    await log(executionId, "error", reason);
    const nextStatus = attemptCount < maxAttempts ? "RETRY" : timedOut ? "TIMED_OUT" : "FAILED";
    logStructuredEvent("collector.failed", {
      level: "error",
      searchId: current.searchId,
      executionId,
      collectorKey: current.collectorKey,
      storeId: current.store?.id ?? null,
      attemptCount,
      maxAttempts,
      status: nextStatus,
      failureReason: reason,
    });
    if (attemptCount < maxAttempts) {
      await serverGraphql(
        `mutation RetryCollectorExecution($executionId: UUID!, $failureReason: String!) @auth(level: NO_ACCESS) {
          collectorExecution_update(id: $executionId, data: { status: RETRY, failureReason: $failureReason })
        }`,
        { executionId, failureReason: reason },
      );
      return { id: executionId, status: "RETRY", failureReason: reason };
    }
    await serverGraphql(
      `mutation FailCollectorExecution($executionId: UUID!, $status: CollectorExecutionStatus!, $failureReason: String!) @auth(level: NO_ACCESS) {
        collectorExecution_update(id: $executionId, data: {
          status: $status
          failureReason: $failureReason
          finishedAt_expr: "request.time"
        })
      }`,
      {
        executionId,
        status: timedOut ? "TIMED_OUT" : "FAILED",
        failureReason: reason,
      },
    );
    return {
      id: executionId,
      status: timedOut ? "TIMED_OUT" : "FAILED",
      failureReason: reason,
    };
  }
}

export async function processQueue({ once = false } = {}) {
  const results = [];
  let rounds = 0;
  while (rounds < 50) {
    rounds += 1;
    const pending = await serverGraphql(PENDING_QUERY, { limit: DEFAULTS.concurrency });
    const batch = pending.collectorExecutions ?? [];
    if (batch.length === 0) {
      break;
    }
    const settled = await Promise.allSettled(batch.map((item) => processExecution(item.id)));
    for (const item of settled) {
      if (item.status === "fulfilled") {
        results.push(item.value);
      } else {
        results.push({ status: "FAILED", failureReason: String(item.reason) });
      }
    }
    if (!once) {
      break;
    }
  }
  return results;
}
