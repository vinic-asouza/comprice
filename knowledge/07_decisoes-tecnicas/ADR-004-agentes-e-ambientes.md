---
type: adr
id: ADR-004
titulo: Agentes, MCPs e ambientes
status: Aceito
data: 2026-12-10
autor: PRD v3.0
decisores: [PRD v3.0]
tags: [agentes, segurança]
supersede:
supersedido_por:
---

# ADR-004 — Agentes, MCPs e ambientes

## Contexto e problema

O Cursor é o ambiente de desenvolvimento. Os agentes precisam ler a arquitetura e operar Firebase e Google Cloud sem credencial irrestrita e sem escrever em produção por conta própria.

## Forças em jogo

- O Ledger Flow já define os papéis do ciclo da Issue.
- MCP é ferramenta de desenvolvimento, não runtime.
- Produção exige aprovação para escrita, IAM, migration destrutiva e deploy.

## Decisão

O ciclo de Issue é o do Ledger Flow 2.0.0. Schema, coletores e infraestrutura são implementação e arquitetura dentro desses papéis, com a base em `knowledge/`. MCPs de desenvolvimento: Firebase, Google Cloud, GitHub, Playwright e Context7. Onde não houver ferramenta MCP, vale a CLI oficial. O gerenciador de pacotes é o npm.

Local pode ser alterado pelo agente. Desenvolvimento na nuvem, quando for pedido, também. Produção é leitura e diagnóstico até aprovação explícita. Deploy nunca é automático.

## Opções consideradas

### Opção 1: Instruções soltas por tarefa

Cada sessão inventa o ciclo e as ferramentas. O histórico da demanda deixa de ter um lugar só.

### Opção 2: Ledger Flow (escolhida)

Os papéis, o Linear e a base `knowledge/` seguem o método pinado em `ledger_flow_version`. A stack do Comprice fica na regra de projeto.

## Justificativa

O Ledger Flow já cobre refinamento, implementação, review, QA e documentação. Schema, workers e infraestrutura cabem nesse ciclo.

## Consequências

- `.cursor/rules/projeto.mdc` aponta a stack e as proibições.
- A disponibilidade real de cada MCP será conferida na versão instalada do Cursor.
- O gerenciador de pacotes é o npm.

## Conformidade

| Mecanismo | Descrição |
| --- | --- |
| Regra de projeto | Agente lê `.cursor/rules/projeto.mdc` antes de introduzir serviço ou banco |
| Deploy | Merge e `Done` não publicam produção |
| Segredos | Credencial versionada reprova o PR |
