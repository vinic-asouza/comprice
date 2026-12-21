"use client";

import { FormEvent, useState } from "react";
import {
  compareSearchForView,
  type SearchListItem,
  type SearchResultRecord,
} from "@/lib/compare-search";
import { runMutation, runQuery } from "@/lib/firebase";

type FamilyHome = { familyMembers: Array<{ family: { id: string; name: string } }> };
type UserRecord = { users: Array<{ id: string }> };
type ListSummary = { id: string; name: string };
type StoreChoice = {
  id: string;
  name: string;
  city?: string | null;
  state?: string | null;
  supermarketStores_on_supermarket?: Array<{
    id: string;
    name: string;
    address?: string | null;
    city?: string | null;
    state?: string | null;
  }> | null;
};
type SearchSummary = {
  id: string;
  status: string;
  respectPreferredBrand: boolean;
  allowAlternatives: boolean;
  createdAt: string;
  list: { id: string; name: string };
};
type SearchDetail = {
  id: string;
  status: string;
  respectPreferredBrand: boolean;
  allowAlternatives: boolean;
  createdAt: string;
  list: { id: string; name: string };
  priceSearchStores_on_search?: Array<{
    collectorKey: string;
    status: string;
    executionId?: string | null;
    supermarket: { id: string; name: string };
    store: { id: string; name: string; city?: string | null; state?: string | null };
  }> | null;
  priceSearchResults_on_search?: SearchResultRecord[] | null;
};
type ListDetail = {
  shoppingLists: Array<{
    id: string;
    shoppingListItems_on_list?: Array<{
      id: string;
      quantity: number;
      product: { id: string; name: string };
      shoppingListItemAlternatives_on_item?: Array<{ product: { id: string } }> | null;
    }> | null;
  }>;
};

const statusLabel: Record<string, string> = {
  PENDING: "Na fila",
  RUNNING: "Em andamento",
  COMPLETED: "Concluída",
  PARTIAL: "Parcial",
  FAILED: "Com falha",
  SUCCEEDED: "Concluída",
  RETRY: "Tentando novamente",
};

const confidenceLabel: Record<string, string> = {
  STORE_CONFIRMED: "Filial confirmada",
  REGION_CONFIRMED: "Regional",
  UNVERIFIED: "Não verificada",
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR");
}

export function ComparatorScreen() {
  const [familyId, setFamilyId] = useState("");
  const [userId, setUserId] = useState("");
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [supermarkets, setSupermarkets] = useState<StoreChoice[]>([]);
  const [searches, setSearches] = useState<SearchSummary[]>([]);
  const [selectedListId, setSelectedListId] = useState("");
  const [selectedStores, setSelectedStores] = useState<Record<string, { supermarketId: string; collectorKey: string }>>({});
  const [respectPreferredBrand, setRespectPreferredBrand] = useState(true);
  const [allowAlternatives, setAllowAlternatives] = useState(true);
  const [detail, setDetail] = useState<SearchDetail | null>(null);
  const [listItems, setListItems] = useState<SearchListItem[]>([]);
  const [evidenceText, setEvidenceText] = useState<{ ref: string; content: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    setError("");
    const [family, currentUser] = await Promise.all([
      runQuery<FamilyHome>("MyFamilies"),
      runQuery<UserRecord>("CurrentUser"),
    ]);
    const currentFamily = family.familyMembers[0]?.family.id ?? "";
    const currentUserId = currentUser.users[0]?.id ?? "";
    setFamilyId(currentFamily);
    setUserId(currentUserId);
    if (!currentFamily) {
      setSearches([]);
      setDetail(null);
      setLoaded(true);
      return;
    }
    const [listData, storeData, searchData] = await Promise.all([
      runQuery<{ shoppingLists: ListSummary[] }>("MyShoppingLists"),
      runQuery<{ supermarkets: StoreChoice[] }>("SearchStoreChoices"),
      runQuery<{ priceSearches: SearchSummary[] }>("ListFamilyPriceSearches", { familyId: currentFamily }),
    ]);
    setLists(listData.shoppingLists);
    setSupermarkets(storeData.supermarkets);
    setSearches(searchData.priceSearches);
    setLoaded(true);
  }

  async function openSearch(searchId: string, currentFamily = familyId) {
    setError("");
    setEvidenceText(null);
    const data = await runQuery<{ priceSearches: SearchDetail[] }>("GetPriceSearchDetail", {
      searchId,
      familyId: currentFamily,
    });
    const current = data.priceSearches[0] ?? null;
    setDetail(current);
    if (!current) {
      setListItems([]);
      return;
    }
    const listData = await runQuery<ListDetail>("ShoppingListDetail", { listId: current.list.id });
    const rawItems = listData.shoppingLists[0]?.shoppingListItems_on_list ?? [];
    setListItems(
      rawItems.map((item) => ({
        id: item.id,
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        alternativeProductIds: (item.shoppingListItemAlternatives_on_item ?? []).map((alt) => alt.product.id),
      })),
    );
  }

  function toggleStore(storeId: string, supermarketId: string) {
    setSelectedStores((prev) => {
      const next = { ...prev };
      if (next[storeId]) {
        delete next[storeId];
      } else {
        next[storeId] = { supermarketId, collectorKey: "example-success" };
      }
      return next;
    });
  }

  async function onCreateSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!familyId || !userId || !selectedListId) {
      setError("Escolha uma lista da família para pesquisar.");
      return;
    }
    const storeEntries = Object.entries(selectedStores);
    if (storeEntries.length === 0) {
      setError("Selecione ao menos uma filial para pesquisar.");
      return;
    }
    setPending(true);
    try {
      const created = await runMutation<{ priceSearch_insert: { id: string } }>("CreatePriceSearch", {
        familyId,
        listId: selectedListId,
        userId,
        respectPreferredBrand,
        allowAlternatives,
      });
      const searchId = created.priceSearch_insert.id;
      for (const [storeId, info] of storeEntries) {
        await runMutation("AddPriceSearchStore", {
          familyId,
          searchId,
          supermarketId: info.supermarketId,
          storeId,
          collectorKey: info.collectorKey,
        });
      }
      await refresh();
      await openSearch(searchId, familyId);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível abrir a pesquisa.");
    } finally {
      setPending(false);
    }
  }

  async function loadEvidence(ref: string) {
    setError("");
    try {
      const response = await fetch(`/api/evidence?ref=${encodeURIComponent(ref)}`);
      const payload = (await response.json()) as { ref?: string; content?: string; error?: string };
      if (!response.ok || !payload.content) {
        setError(payload.error ?? "Não foi possível abrir a evidência local.");
        return;
      }
      setEvidenceText({ ref, content: payload.content });
    } catch {
      setError("Não foi possível consultar a evidência local.");
    }
  }

  const comparison = detail
    ? compareSearchForView(listItems, detail.priceSearchResults_on_search ?? [])
    : null;

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-neutral-200 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Comparador de preços</h2>
        <button
          type="button"
          className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
          onClick={() => void refresh()}
        >
          {loaded ? "Atualizar" : "Abrir comparador"}
        </button>
      </div>

      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      {!loaded ? (
        <p className="text-sm text-neutral-600">
          Clique em Abrir comparador para disparar pesquisas e consultar resultados da família.
        </p>
      ) : !familyId ? (
        <p className="text-sm text-neutral-600">Entre ou crie uma família para usar o comparador.</p>
      ) : (
        <>
          <form className="flex flex-col gap-3 rounded-md border border-neutral-200 p-3" onSubmit={onCreateSearch}>
            <h3 className="font-medium">Nova pesquisa</h3>
            <label className="flex flex-col gap-1 text-sm">
              Lista de compras
              <select
                className="rounded-md border border-neutral-300 px-3 py-2"
                value={selectedListId}
                onChange={(event) => setSelectedListId(event.target.value)}
              >
                <option value="">Selecione uma lista</option>
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Filiais</span>
              {supermarkets.length === 0 ? (
                <p className="text-neutral-600">Nenhuma filial cadastrada.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {supermarkets.flatMap((sup) =>
                    (sup.supermarketStores_on_supermarket ?? []).map((store) => (
                      <label key={store.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedStores[store.id])}
                          onChange={() => toggleStore(store.id, sup.id)}
                        />
                        <span>
                          {sup.name} — {store.name}
                          {store.city ? ` (${store.city}/${store.state ?? ""})` : ""}
                        </span>
                      </label>
                    )),
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={respectPreferredBrand}
                  onChange={(event) => setRespectPreferredBrand(event.target.checked)}
                />
                Respeitar marca preferida
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={allowAlternatives}
                  onChange={(event) => setAllowAlternatives(event.target.checked)}
                />
                Aceitar alternativas
              </label>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-fit rounded-md bg-neutral-900 px-4 py-2 text-sm text-white disabled:opacity-60"
            >
              {pending ? "Abrindo pesquisa…" : "Disparar pesquisa"}
            </button>
          </form>

          <div className="flex flex-col gap-2">
            <h3 className="font-medium">Pesquisas da família</h3>
            {searches.length === 0 ? (
              <p className="text-sm text-neutral-600">Nenhuma pesquisa aberta ainda.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {searches.map((search) => (
                  <li
                    key={search.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm"
                  >
                    <div>
                      <p className="font-medium">{search.list.name}</p>
                      <p className="text-neutral-600">
                        {statusLabel[search.status] ?? search.status} · {formatDate(search.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="rounded-md border border-neutral-300 px-3 py-1"
                      onClick={() => void openSearch(search.id)}
                    >
                      Ver resultado
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {detail && comparison ? (
            <div className="flex flex-col gap-4 rounded-md border border-neutral-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold">Pesquisa: {detail.list.name}</h3>
                  <p className="text-sm text-neutral-600">
                    Status: {statusLabel[detail.status] ?? detail.status} · {formatDate(detail.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
                  onClick={() => void openSearch(detail.id)}
                >
                  Recarregar andamento
                </button>
              </div>

              <div className="flex flex-col gap-1 text-sm">
                <h4 className="font-medium">Andamento por filial</h4>
                {(detail.priceSearchStores_on_search ?? []).map((entry) => (
                  <p key={entry.store.id} className="text-neutral-700">
                    {entry.supermarket.name} — {entry.store.name}: {statusLabel[entry.status] ?? entry.status}
                  </p>
                ))}
              </div>

              <div className="flex flex-col gap-2 text-sm">
                <h4 className="font-medium">Melhor combinação de lojas</h4>
                {comparison.bestCombination.found === 0 ? (
                  <p className="text-neutral-600">
                    Nenhum preço presencial atual com filial confirmada ainda.
                  </p>
                ) : (
                  <div className="rounded-md bg-neutral-50 p-3">
                    <p>
                      Total estimado: <strong>R$ {comparison.bestCombination.totalCost}</strong> em{" "}
                      {comparison.bestCombination.storeCount} loja(s) ({comparison.bestCombination.found} encontrado(s),{" "}
                      {comparison.bestCombination.missing} não encontrado(s)).
                    </p>
                    {comparison.bestCombination.savingsVsBestSingle !== "0.00" ? (
                      <p className="text-emerald-700">
                        Economia de R$ {comparison.bestCombination.savingsVsBestSingle} frente à melhor loja única.
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 text-sm">
                <h4 className="font-medium">Resultado por supermercado</h4>
                {comparison.byStore.length === 0 ? (
                  <p className="text-neutral-600">Sem supermercados no ranking principal.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {comparison.byStore.map((store) => (
                      <li key={store.storeId} className="rounded-md border border-neutral-200 p-2">
                        <p className="font-medium">
                          {store.supermarketName} — {store.storeName}: R$ {store.totalCost}
                        </p>
                        <p className="text-neutral-600">
                          Encontrados: {store.found} · Faltantes: {store.missing} · Equivalentes: {store.equivalents}
                          {store.savings !== "0.00" ? ` · Economia: R$ ${store.savings}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-col gap-2 text-sm">
                <h4 className="font-medium">Resultado por produto (ranking principal)</h4>
                {comparison.byProduct.map((entry) => (
                  <div key={entry.listItemId} className="rounded-md border border-neutral-200 p-2">
                    <p className="font-medium">{entry.productName}</p>
                    {entry.offers.length === 0 ? (
                      <p className="text-neutral-600">Sem preço presencial confirmado atual.</p>
                    ) : (
                      <ul className="mt-1 flex flex-col gap-1">
                        {entry.offers.map((offer) => (
                          <li key={offer.resultId} className="flex flex-col gap-0.5 border-t border-neutral-100 pt-1">
                            <p>
                              <strong>R$ {offer.totalCost}</strong> ({offer.packagesNeeded} emb. × R$ {offer.packagePrice}) —{" "}
                              {offer.supermarketName} ({offer.storeName})
                            </p>
                            <p className="text-xs text-neutral-600">
                              Confiança: {confidenceLabel[offer.classification] ?? offer.classification} · Presencial ·
                              Coletado em {formatDate(offer.collectedAt)}
                              {offer.clubPrice ? ` · Clube à parte: R$ ${offer.clubPrice}` : ""}
                              {offer.promotionCondition ? ` · Promoção: ${offer.promotionCondition}` : ""}
                            </p>
                            <div className="flex flex-wrap gap-3 text-xs">
                              <span className="text-neutral-600">Origem: {offer.originUrl}</span>
                              <button
                                type="button"
                                className="underline"
                                onClick={() => void loadEvidence(offer.evidenceRef)}
                              >
                                Ver evidência ({offer.evidenceRef})
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>

              {comparison.regionalResults.length > 0 ? (
                <div className="flex flex-col gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
                  <h4 className="font-medium text-amber-900">
                    Preços regionais (fora do ranking principal)
                  </h4>
                  <ul className="flex flex-col gap-1">
                    {comparison.regionalResults.map((result) => (
                      <li key={result.id}>
                        {result.product.name} — {result.supermarket.name} ({result.store.name}): R${" "}
                        {Number(result.packagePrice).toFixed(2)} · {formatDate(result.collectedAt)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {comparison.staleResults.length > 0 ? (
                <div className="flex flex-col gap-2 rounded-md border border-neutral-300 bg-neutral-50 p-3 text-sm">
                  <h4 className="font-medium text-neutral-800">
                    Preços antigos (não exibidos como atuais)
                  </h4>
                  <ul className="flex flex-col gap-1 text-neutral-600">
                    {comparison.staleResults.map((result) => (
                      <li key={result.id}>
                        {result.product.name} — {result.supermarket.name}: R$ {Number(result.packagePrice).toFixed(2)} ·
                        coletado em {formatDate(result.collectedAt)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {evidenceText ? (
                <div className="flex flex-col gap-1 rounded-md border border-neutral-300 bg-neutral-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <strong>Evidência local: {evidenceText.ref}</strong>
                    <button type="button" className="underline" onClick={() => setEvidenceText(null)}>
                      Fechar
                    </button>
                  </div>
                  <pre className="max-h-60 overflow-auto whitespace-pre-wrap">{evidenceText.content}</pre>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
