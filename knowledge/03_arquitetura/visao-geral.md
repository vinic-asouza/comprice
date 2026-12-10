# Visão geral

O Comprice usa Firebase e Google Cloud. O banco central é PostgreSQL no Cloud SQL, acessado pelo Firebase SQL Connect. O Firestore não é o banco principal.

Frontend, backend e coletores ficam desacoplados. Serviço gerenciado entra quando o módulo precisa dele.

```text
Next.js (Firebase App Hosting)
  → Firebase Authentication + App Check
  → Firebase SQL Connect
  → Cloud SQL PostgreSQL

Pesquisa do usuário
  → registro da pesquisa
  → Cloud Tasks (uma tarefa por supermercado ou filial)
  → Cloud Run (worker Docker + Playwright)
  → normalização e validação de filial/modalidade
  → Cloud Storage (evidências) + PostgreSQL (resultados)
  → comparador no frontend
```

## Papéis

O ciclo de Issue é o do Ledger Flow 2.0.0: Product Analyst, Software Architect, Backend Engineer, Frontend Engineer, Tech Lead, QA Analyst e Technical Writer. Schema, coletores e infraestrutura entram nesses papéis, com a base em `knowledge/`. Produção segue `knowledge/02_regras-de-negocio/politicas-e-restricoes.md`.

## O que ainda não está no repositório

Não há aplicação Next.js, schema SQL Connect, worker nem projeto Firebase criados. A árvore `workers/collectors/` do PRD é o alvo, não o layout atual.
