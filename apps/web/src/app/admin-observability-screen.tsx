"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { runQuery } from "@/lib/firebase";

type ExecutionRow = {
  id: string;
  searchId?: string | null;
  collectorKey: string;
  status: string;
  attemptCount: number;
  classification?: string | null;
  modality?: string | null;
  failureReason?: string | null;
  createdAt: string;
  store: { id: string; name: string };
  supermarket: { id: string; name: string };
};

type ExecutionDetail = ExecutionRow & {
  idempotencyKey: string;
  originUrl?: string | null;
  method?: string | null;
  packagePrice?: number | null;
  unitPrice?: number | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  collectedAt?: string | null;
  collectorExecutionLogs_on_execution?: Array<{
    id: string;
    level: string;
    message: string;
    createdAt: string;
  }> | null;
  collectorEvidence_on_execution?: Array<{
    id: string;
    fileRef: string;
    originUrl?: string | null;
    method?: string | null;
    collectedAt: string;
  }> | {
    id: string;
    fileRef: string;
    originUrl?: string | null;
    method?: string | null;
    collectedAt: string;
  } | null;
};

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR");
}

function evidenceOf(detail: ExecutionDetail) {
  const raw = detail.collectorEvidence_on_execution;
  if (!raw) return null;
  return Array.isArray(raw) ? raw[0] ?? null : raw;
}

export function AdminObservabilityScreen() {
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const [executions, setExecutions] = useState<ExecutionRow[]>([]);
  const [searchFilter, setSearchFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [detail, setDetail] = useState<ExecutionDetail | null>(null);
  const [evidenceText, setEvidenceText] = useState<{ ref: string; content: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadExecutions = useCallback(async (searchId = "") => {
    setError("");
    setLoading(true);
    try {
      const trimmed = searchId.trim();
      const data = trimmed
        ? await runQuery<{ collectorExecutions: ExecutionRow[] }>("ListCollectorExecutionsBySearch", {
            searchId: trimmed,
          })
        : await runQuery<{ collectorExecutions: ExecutionRow[] }>("ListCollectorExecutions");
      setExecutions(data.collectorExecutions ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível carregar as execuções.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    runQuery<{ users: Array<{ systemAdmin: boolean }> }>("CurrentSystemAdmin")
      .then(async (data) => {
        if (cancelled) return;
        const admin = data.users[0]?.systemAdmin === true;
        setAllowed(admin);
        setReady(true);
        if (admin) {
          await loadExecutions();
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAllowed(false);
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loadExecutions]);

  if (!ready || !allowed) {
    return null;
  }

  async function openDetail(executionId: string) {
    setError("");
    setEvidenceText(null);
    try {
      const data = await runQuery<{ collectorExecutions: ExecutionDetail[] }>("CollectorExecutionDetail", {
        executionId,
      });
      setDetail(data.collectorExecutions[0] ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível abrir o detalhe da execução.");
    }
  }

  async function loadEvidence(ref: string) {
    setError("");
    try {
      const response = await fetch(`/api/evidence?ref=${encodeURIComponent(ref)}`);
      const payload = (await response.json()) as { ref?: string; content?: string; error?: string };
      if (!response.ok || !payload.content) {
        setError(payload.error ?? "Não foi possível ler a evidência local.");
        return;
      }
      setEvidenceText({ ref, content: payload.content });
    } catch {
      setError("Não foi possível consultar a evidência local.");
    }
  }

  function onFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadExecutions(searchFilter);
  }

  const visibleExecutions = statusFilter
    ? executions.filter((item) => item.status === statusFilter)
    : executions;

  const detailEvidence = detail ? evidenceOf(detail) : null;

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-neutral-200 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Observabilidade local (admin)</h2>
        <button
          type="button"
          className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
          disabled={loading}
          onClick={() => void loadExecutions(searchFilter)}
        >
          {loading ? "Atualizando…" : "Atualizar"}
        </button>
      </div>

      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      <form className="flex flex-wrap items-end gap-2 text-sm" onSubmit={onFilterSubmit}>
        <label className="flex flex-col gap-1">
          Filtrar por pesquisa (searchId)
          <input
            type="text"
            placeholder="UUID da pesquisa"
            className="rounded-md border border-neutral-300 px-3 py-1.5"
            value={searchFilter}
            onChange={(event) => setSearchFilter(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          Status
          <select
            className="rounded-md border border-neutral-300 px-3 py-1.5"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">Todos</option>
            <option value="PENDING">PENDING</option>
            <option value="RUNNING">RUNNING</option>
            <option value="RETRY">RETRY</option>
            <option value="SUCCEEDED">SUCCEEDED</option>
            <option value="FAILED">FAILED</option>
            <option value="TIMED_OUT">TIMED_OUT</option>
          </select>
        </label>
        <button type="submit" className="rounded-md bg-neutral-900 px-3 py-1.5 text-white">
          Filtrar
        </button>
      </form>

      {visibleExecutions.length === 0 ? (
        <p className="text-sm text-neutral-600">Nenhuma execução encontrada para o filtro atual.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visibleExecutions.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-md border border-neutral-200 px-3 py-2 text-sm"
            >
              <div>
                <p className="font-medium">
                  {item.collectorKey} · {item.supermarket.name} — {item.store.name} ({item.status})
                </p>
                <p className="text-xs text-neutral-600">
                  Tentativas: {item.attemptCount}
                  {item.searchId ? ` · Pesquisa: ${item.searchId}` : ""}
                  {item.failureReason ? ` · Falha: ${item.failureReason}` : ""} · {formatDate(item.createdAt)}
                </p>
              </div>
              <button
                type="button"
                className="rounded-md border border-neutral-300 px-3 py-1"
                onClick={() => void openDetail(item.id)}
              >
                Ver logs e evidência
              </button>
            </li>
          ))}
        </ul>
      )}

      {detail ? (
        <div className="flex flex-col gap-3 rounded-md border border-neutral-300 bg-neutral-50 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <strong>
              Execução {detail.id} ({detail.status})
            </strong>
            <button type="button" className="text-xs underline" onClick={() => setDetail(null)}>
              Fechar
            </button>
          </div>
          <p className="text-xs text-neutral-700">
            Coletor: {detail.collectorKey} · Pesquisa: {detail.searchId ?? "—"} · Classificação:{" "}
            {detail.classification ?? "—"} · Modalidade: {detail.modality ?? "—"} · Início:{" "}
            {formatDate(detail.startedAt)} · Fim: {formatDate(detail.finishedAt)}
          </p>
          {detail.failureReason ? (
            <p className="text-xs text-red-700">Motivo da falha: {detail.failureReason}</p>
          ) : null}

          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-semibold uppercase text-neutral-600">Logs de execução</h3>
            {(detail.collectorExecutionLogs_on_execution ?? []).length === 0 ? (
              <p className="text-xs text-neutral-600">Sem logs registrados.</p>
            ) : (
              <ul className="flex flex-col gap-1 text-xs">
                {(detail.collectorExecutionLogs_on_execution ?? []).map((entry) => (
                  <li key={entry.id} className="rounded bg-white px-2 py-1 font-mono">
                    [{entry.level.toUpperCase()}] {formatDate(entry.createdAt)} — {entry.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-semibold uppercase text-neutral-600">Evidência local</h3>
            {detailEvidence ? (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span>Arquivo: {detailEvidence.fileRef}</span>
                {detailEvidence.originUrl ? <span>Origem: {detailEvidence.originUrl}</span> : null}
                <button
                  type="button"
                  className="underline"
                  onClick={() => void loadEvidence(detailEvidence.fileRef)}
                >
                  Abrir evidência
                </button>
              </div>
            ) : (
              <p className="text-xs text-neutral-600">Nenhuma evidência gravada para esta execução.</p>
            )}
          </div>

          {evidenceText ? (
            <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded bg-white p-2 text-xs">
              {evidenceText.content}
            </pre>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
