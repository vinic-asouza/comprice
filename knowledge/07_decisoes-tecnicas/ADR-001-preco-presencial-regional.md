---
type: adr
id: ADR-001
titulo: Preço presencial e regional no MVP
status: Aceito
data: 2026-12-10
autor: PRD Comprice v3.0
decisores: [PRD v3.0]
tags: [produto, comparação]
supersede:
supersedido_por:
---

# ADR-001 — Preço presencial e regional no MVP

## Contexto e problema

O produto precisa dizer qual supermercado é mais barato sem tratar preço de site, de delivery ou de outra cidade como se fosse o preço da loja física em Marília.

## Forças em jogo

- A confiança do preço vale mais do que a quantidade de resultados.
- O MVP cabe numa cidade.
- Pesquisa nasce de um pedido do usuário, não de uma varredura contínua.

## Decisão

O Comprice começa em Marília/SP, em filiais físicas dessa região. O ranking principal só recebe preço presencial com filial confirmada. Preço regional fica em seção separada. Delivery e preço antigo não ocupam o lugar do preço atual da loja. A pesquisa é sob demanda.

## Opções consideradas

### Opção 1: Agregar qualquer preço público encontrado

Mais resultados no primeiro dia. O usuário não distingue loja, delivery e outra praça.

### Opção 2: Só preço presencial rastreável (escolhida)

Menos cobertura no início. O número mostrado pode ser justificado.

## Justificativa

O princípio do produto é o menor preço que se consegue rastrear. Cobertura sem filial e modalidade quebra esse princípio.

## Consequências

- Coletores precisam classificar `STORE_CONFIRMED`, `REGION_CONFIRMED` e `UNVERIFIED`.
- Expansão nacional fica fora do MVP.

## Conformidade

| Mecanismo | Descrição |
| --- | --- |
| Regra de comparação | Preço sem `STORE_CONFIRMED` não entra no ranking principal |
| Teste de coletor | Origem, filial e modalidade presentes na evidência |
| Revisão | Delivery ou preço antigo apresentado como atual reprova o PR |
