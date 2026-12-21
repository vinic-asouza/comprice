"use client";

import { useState } from "react";
import { runQuery } from "@/lib/firebase";
import {
  HISTORY_PERIODS,
  type HistoryPeriodDays,
  type PriceHistoryPoint,
  prepareHistoryView,
  sinceIsoForPeriod,
} from "@/lib/price-history-view";

type FamilyHome = { familyMembers: Array<{ family: { id: string; name: string } }> };

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR");
}

export function HistoryScreen() {
  const [familyId, setFamilyId] = useState("");
  const [period, setPeriod] = useState<HistoryPeriodDays>(30);
  const [productFilter, setProductFilter] = useState("");
  const [points, setPoints] = useState<PriceHistoryPoint[]>([]);
  const [evidenceText, setEvidenceText] = useState<{ ref: string; content: string } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(days: HistoryPeriodDays = period) {
    setError("");
    setLoading(true);
    try {
      const family = await runQuery<FamilyHome>("MyFamilies");
      const currentFamily = family.familyMembers[0]?.family.id ?? "";
      setFamilyId(currentFamily);
      if (!currentFamily) {
        setPoints([]);
        setLoaded(true);
        return;
      }
      const data = await runQuery<{ priceHistories: PriceHistoryPoint[] }>("ListFamilyPriceHistory", {
        familyId: currentFamily,
        since: sinceIsoForPeriod(days),
      });
      setPeriod(days);
      setPoints(data.priceHistories);
      setLoaded(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível carregar o histórico.");
    } finally {
      setLoading(false);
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

  const productOptions = [...new Map(points.map((p) => [p.product.id, p.product.name])).entries()];
  const view = prepareHistoryView(points, productFilter);

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-neutral-200 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Histórico de preços</h2>
        <button
          type="button"
          className="rounded-md border border-neutral-300 px-3 py-1 text-sm"
          disabled={loading}
          onClick={() => void load(period)}
        >
          {loading ? "Carregando…" : loaded ? "Atualizar" : "Abrir histórico"}
        </button>
      </div>

      {error ? (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}

      {!loaded ? (
        <p className="text-sm text-neutral-600">
          Clique em Abrir histórico para consultar preços passados da família nos últimos 7, 30, 60 ou 90 dias.
        </p>
      ) : !familyId ? (
        <p className="text-sm text-neutral-600">Entre ou crie uma família para consultar o histórico.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Período do histórico">
              {HISTORY_PERIODS.map((days) => (
                <button
                  key={days}
                  type="button"
                  disabled={loading}
                  className={
                    period === days
                      ? "rounded-md bg-neutral-900 px-3 py-1 text-sm text-white"
                      : "rounded-md border border-neutral-300 px-3 py-1 text-sm"
                  }
                  onClick={() => void load(days)}
                >
                  {days} dias
                </button>
              ))}
            </div>

            {productOptions.length > 0 ? (
              <label className="flex items-center gap-2 text-sm">
                Produto
                <select
                  className="rounded-md border border-neutral-300 px-2 py-1"
                  value={productFilter}
                  onChange={(event) => setProductFilter(event.target.value)}
                >
                  <option value="">Todos</option>
                  {productOptions.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <p className="text-xs text-neutral-600">
            Preços antigos são exibidos apenas como referência histórica e nunca substituem o preço atual da pesquisa.
          </p>

          {view.points.length === 0 ? (
            <p className="text-sm text-neutral-600">Nenhum ponto de histórico registrado nos últimos {period} dias.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-4 rounded-md bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
                <span>Pontos no período: {view.points.length}</span>
                <span>Atuais: {view.currentCount}</span>
                <span>Antigos (histórico): {view.historicalCount}</span>
                {view.minPrice ? <span>Menor: R$ {view.minPrice}</span> : null}
                {view.maxPrice ? <span>Maior: R$ {view.maxPrice}</span> : null}
              </div>

              <ul className="flex flex-col gap-2">
                {view.points.map((point) => {
                  const isCurrent = point.effectiveFreshness === "CURRENT";
                  return (
                    <li
                      key={point.id}
                      className={
                        isCurrent
                          ? "flex flex-col gap-1 rounded-md border border-emerald-200 bg-emerald-50/40 p-3 text-sm"
                          : "flex flex-col gap-1 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-sm"
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">
                          {point.product.name}
                          {point.product.brand?.name ? ` (${point.product.brand.name})` : ""} — R${" "}
                          {Number(point.packagePrice).toFixed(2)}
                        </p>
                        <span
                          className={
                            isCurrent
                              ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900"
                              : "rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900"
                          }
                        >
                          {isCurrent ? "Preço atual" : "Preço antigo (histórico)"}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-700">
                        {point.supermarket.name} — {point.store.name} · Coletado em {formatDate(point.collectedAt)}
                        {point.promotionCondition ? ` · Condição: ${point.promotionCondition}` : ""}
                        {point.clubPrice !== undefined && point.clubPrice !== null
                          ? ` · Clube à parte: R$ ${Number(point.clubPrice).toFixed(2)}`
                          : ""}
                      </p>
                      <div className="flex flex-wrap gap-3 text-xs text-neutral-600">
                        <span>Origem: {point.originUrl}</span>
                        <button
                          type="button"
                          className="underline"
                          onClick={() => void loadEvidence(point.evidenceRef)}
                        >
                          Ver evidência ({point.evidenceRef})
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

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
        </>
      )}
    </section>
  );
}
