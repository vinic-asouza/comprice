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

## O que já está no repositório

A base local da [DEV-241](https://linear.app/white-space-001/issue/DEV-241/configurar-a-base-local-para-iniciar-a-implementacao) tem `apps/web`, `workers/collectors` e o projeto Firebase local `demo-comprice`. O schema do emulador em `dataconnect/schema/schema.gql` cobre usuários, famílias, catálogo, listas e supermercados. Depois de entrar, a tela local mostra família, catálogo e listas. A administração de supermercados aparece só para `users.systemAdmin`. Não há projeto na nuvem.

## O que ainda não está no repositório

Pesquisa, coletor de preço e deploy. A árvore `workers/collectors/src/core/` do PRD continua sendo o alvo.
