import { serverGraphql } from "./dataconnect.js";
import { logStructuredEvent } from "./local-logger.js";

const LOAD_SEARCH = `
  query PriceSearchDispatchContext($searchId: UUID!) @auth(level: NO_ACCESS) {
    priceSearches(where: { id: { eq: $searchId } }, limit: 1) {
      id
      status
      priceSearchStores_on_search {
        collectorKey
        status
        executionId
        supermarket { id }
        store { id }
      }
    }
  }
`;

export async function dispatchPriceSearch(searchId) {
  const data = await serverGraphql(LOAD_SEARCH, { searchId });
  const search = data.priceSearches[0];
  if (!search) {
    throw new Error("pesquisa não encontrada");
  }

  const dispatched = [];
  for (const entry of search.priceSearchStores_on_search ?? []) {
    if (entry.executionId) {
      dispatched.push({ storeId: entry.store.id, executionId: entry.executionId, skipped: true });
      continue;
    }
    const idempotencyKey = `search:${searchId}:store:${entry.store.id}`;
    const inserted = await serverGraphql(
      `mutation EnqueueCollectorExecution(
        $supermarketId: UUID!
        $storeId: UUID!
        $collectorKey: String!
        $idempotencyKey: String!
        $searchId: UUID
      ) @auth(level: NO_ACCESS) {
        collectorExecution_insert(
          data: {
            supermarket: { id: $supermarketId }
            store: { id: $storeId }
            collectorKey: $collectorKey
            idempotencyKey: $idempotencyKey
            searchId: $searchId
            status: PENDING
            attemptCount: 0
          }
        )
      }`,
      {
        supermarketId: entry.supermarket.id,
        storeId: entry.store.id,
        collectorKey: entry.collectorKey,
        idempotencyKey,
        searchId,
      },
    );
    const executionId = inserted.collectorExecution_insert.id;
    await serverGraphql(
      `mutation UpdatePriceSearchStoreExecution(
        $searchId: UUID!
        $storeId: UUID!
        $executionId: UUID!
        $status: CollectorExecutionStatus!
      ) @auth(level: NO_ACCESS) {
        priceSearchStore_update(
          key: { searchId: $searchId, storeId: $storeId }
          data: { executionId: $executionId, status: $status }
        )
      }`,
      { searchId, storeId: entry.store.id, executionId, status: "PENDING" },
    );
    dispatched.push({ storeId: entry.store.id, executionId, skipped: false });
    logStructuredEvent("search.dispatched_store", {
      level: "info",
      searchId,
      executionId,
      collectorKey: entry.collectorKey,
      storeId: entry.store.id,
      status: "PENDING",
    });
  }

  await serverGraphql(
    `mutation UpdatePriceSearchStatus($searchId: UUID!, $status: PriceSearchStatus!) @auth(level: NO_ACCESS) {
      priceSearch_update(id: $searchId, data: { status: $status, startedAt_expr: "request.time" })
    }`,
    { searchId, status: "RUNNING" },
  );

  return { searchId, dispatched };
}
