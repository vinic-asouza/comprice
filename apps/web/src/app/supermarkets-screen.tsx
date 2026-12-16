"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { runMutation, runQuery } from "@/lib/firebase";

type Network = { id: string; name: string; city?: string | null; state?: string | null };
type Source = { id: string; url: string; kind: string; status: string };
type Store = {
  id: string;
  name: string;
  address?: string | null;
  postalCode?: string | null;
  city?: string | null;
  state?: string | null;
  supermarketStoreSources_on_store?: Source[] | null;
};
type Detail = {
  supermarkets: Array<Network & { supermarketStores_on_supermarket?: Store[] | null }>;
};

const kinds = [
  { value: "PAGE", label: "Página" },
  { value: "API", label: "API" },
  { value: "FLYER", label: "Encarte" },
  { value: "PDF", label: "PDF" },
];

const statuses = [
  "PENDING_VALIDATION",
  "DISCOVERING",
  "COLLECTOR_REQUIRED",
  "TESTING",
  "INACTIVE",
  "ERROR",
];

export function SupermarketsScreen() {
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const [networks, setNetworks] = useState<Network[]>([]);
  const [detail, setDetail] = useState<Detail["supermarkets"][number] | null>(null);
  const [networkName, setNetworkName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceKind, setSourceKind] = useState("PAGE");
  const [storeId, setStoreId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  const loadList = useCallback(async () => {
    const data = await runQuery<{ supermarkets: Network[] }>("ListSupermarkets");
    setNetworks(data.supermarkets ?? []);
  }, []);

  const loadDetail = useCallback(async (supermarketId: string) => {
    const data = await runQuery<Detail>("SupermarketDetail", { supermarketId });
    const next = data.supermarkets[0] ?? null;
    setDetail(next);
    setStoreId(next?.supermarketStores_on_supermarket?.[0]?.id ?? "");
  }, []);

  useEffect(() => {
    let cancelled = false;
    runQuery<{ users: Array<{ systemAdmin: boolean }> }>("CurrentSystemAdmin")
      .then(async (data) => {
        if (cancelled) return;
        const admin = data.users[0]?.systemAdmin === true;
        setAllowed(admin);
        if (admin) await loadList();
      })
      .catch(() => {
        if (!cancelled) setAllowed(false);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [loadList]);

  async function onNetwork(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!networkName.trim()) {
      setError("Informe o nome da rede.");
      return;
    }
    setPending(true);
    try {
      const created = await runMutation<{ supermarket_insert: { id: string } }>("CreateSupermarket", {
        name: networkName.trim(),
        city: "Marília",
        state: "SP",
        country: "BR",
      });
      setNetworkName("");
      await loadList();
      await loadDetail(created.supermarket_insert.id);
      setNotice("Rede gravada. Rede e filial são cadastros diferentes.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível gravar a rede.");
    } finally {
      setPending(false);
    }
  }

  async function onStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!detail) {
      setError("Escolha a rede antes da filial.");
      return;
    }
    if (!storeName.trim()) {
      setError("Informe o nome da filial.");
      return;
    }
    setPending(true);
    try {
      const created = await runMutation<{ supermarketStore_insert: { id: string } }>("CreateSupermarketStore", {
        supermarketId: detail.id,
        name: storeName.trim(),
        postalCode: postalCode.trim() || null,
        city: "Marília",
        state: "SP",
        country: "BR",
      });
      await runMutation("CreateSupermarketLocationConfig", {
        storeId: created.supermarketStore_insert.id,
        city: "Marília",
        state: "SP",
        country: "BR",
        notes: "CEP sozinho não prova a filial.",
      });
      setStoreName("");
      setPostalCode("");
      await loadDetail(detail.id);
      setNotice("Filial gravada. O CEP ajuda a localizar e não prova a loja.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível gravar a filial.");
    } finally {
      setPending(false);
    }
  }

  async function onSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!storeId) {
      setError("Escolha a filial antes da fonte.");
      return;
    }
    if (!sourceUrl.trim()) {
      setError("Informe a URL da fonte.");
      return;
    }
    setPending(true);
    try {
      await runMutation("CreateSupermarketStoreSource", {
        storeId,
        url: sourceUrl.trim(),
        kind: sourceKind,
      });
      setSourceUrl("");
      if (detail) await loadDetail(detail.id);
      setNotice("Fonte gravada em PENDING_VALIDATION. Cadastrar a URL não ativa o coletor.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível gravar a fonte.");
    } finally {
      setPending(false);
    }
  }

  async function onStatus(source: Source, status: string) {
    setError("");
    setNotice("");
    setPending(true);
    try {
      await runMutation("UpdateSupermarketStoreSourceStatus", { sourceId: source.id, status });
      if (detail) await loadDetail(detail.id);
      setNotice(`Estado da fonte: ${status}. O coletor não foi executado.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível alterar o estado.");
    } finally {
      setPending(false);
    }
  }

  if (!ready || !allowed) return null;

  return (
    <section className="flex flex-col gap-5 border-t border-neutral-200 pt-5">
      <h2 className="text-xl font-semibold">Supermercados</h2>
      <p className="text-sm text-neutral-700">
        Cadastrar a URL não ativa o coletor. A fonte começa em PENDING_VALIDATION. ACTIVE exige teste e fica fora desta tela.
      </p>

      <form className="flex flex-col gap-3" onSubmit={onNetwork}>
        <label className="flex flex-col gap-1 text-sm" htmlFor="network-name">
          Nome da rede
          <input
            id="network-name"
            className="rounded-md border border-neutral-300 px-3 py-2"
            value={networkName}
            onChange={(event) => setNetworkName(event.target.value)}
          />
        </label>
        <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
          Salvar rede
        </button>
      </form>

      {networks.length === 0 ? <p>Nenhuma rede cadastrada.</p> : null}
      <ul className="flex flex-col gap-2">
        {networks.map((network) => (
          <li key={network.id}>
            <button
              className="underline"
              type="button"
              onClick={() => {
                setError("");
                void loadDetail(network.id);
              }}
            >
              {network.name}
            </button>
          </li>
        ))}
      </ul>

      {detail ? (
        <>
          <h3 className="text-lg font-semibold">{detail.name}</h3>
          <form className="flex flex-col gap-3" onSubmit={onStore}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="store-name">
              Nome da filial
              <input
                id="store-name"
                className="rounded-md border border-neutral-300 px-3 py-2"
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="store-postal">
              CEP da filial
              <input
                id="store-postal"
                className="rounded-md border border-neutral-300 px-3 py-2"
                value={postalCode}
                onChange={(event) => setPostalCode(event.target.value)}
              />
            </label>
            <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
              Salvar filial
            </button>
          </form>

          <form className="flex flex-col gap-3" onSubmit={onSource}>
            <label className="flex flex-col gap-1 text-sm" htmlFor="source-store">
              Filial da fonte
              <select
                id="source-store"
                className="rounded-md border border-neutral-300 px-3 py-2"
                value={storeId}
                onChange={(event) => setStoreId(event.target.value)}
              >
                <option value="">Escolha a filial</option>
                {(detail.supermarketStores_on_supermarket ?? []).map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="source-url">
              URL da fonte
              <input
                id="source-url"
                className="rounded-md border border-neutral-300 px-3 py-2"
                value={sourceUrl}
                onChange={(event) => setSourceUrl(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm" htmlFor="source-kind">
              Tipo da fonte
              <select
                id="source-kind"
                className="rounded-md border border-neutral-300 px-3 py-2"
                value={sourceKind}
                onChange={(event) => setSourceKind(event.target.value)}
              >
                {kinds.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="w-fit rounded-md border border-neutral-300 px-4 py-2 disabled:opacity-60" disabled={pending} type="submit">
              Salvar fonte
            </button>
          </form>

          {(detail.supermarketStores_on_supermarket ?? []).map((store) => (
            <div key={store.id} className="flex flex-col gap-2">
              <h4 className="font-medium">{store.name}</h4>
              {(store.supermarketStoreSources_on_store ?? []).map((source) => (
                <div key={source.id} className="flex flex-col gap-2 rounded-md border border-neutral-200 p-3">
                  <p>
                    {source.url} · {source.status}
                  </p>
                  <label className="flex flex-col gap-1 text-sm" htmlFor={`status-${source.id}`}>
                    Novo estado da fonte
                    <select
                      id={`status-${source.id}`}
                      className="rounded-md border border-neutral-300 px-3 py-2"
                      defaultValue={statuses.includes(source.status) ? source.status : "PENDING_VALIDATION"}
                      onChange={(event) => {
                        void onStatus(source, event.target.value);
                      }}
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ))}
            </div>
          ))}
        </>
      ) : null}

      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-sm text-neutral-700">{notice}</p> : null}
    </section>
  );
}
