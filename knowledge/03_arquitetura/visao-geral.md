# Visão geral

O Comprice usa Firebase e, quando o ambiente de nuvem existir, Google Cloud. O banco central é PostgreSQL, acessado pelo Firebase SQL Connect. O Firestore não é o banco principal.

Frontend, backend e coletores ficam desacoplados. Serviço gerenciado entra quando o módulo precisa dele. A validação do MVP roda no emulador e no worker local, conforme a ADR-005.

```text
Next.js local
  → Firebase Authentication + App Check no emulador
  → Firebase SQL Connect no emulador
  → PGlite

Pesquisa do usuário
  → registro da pesquisa no emulador
  → uma execução por filial, no worker local
  → Playwright quando a fonte pública exigir
  → normalização e validação de filial/modalidade
  → evidência em disco local + resultado no emulador
  → comparador no frontend
```

Produção, quando for pedida e aprovada, publica o Next.js no App Hosting, o banco no Cloud SQL, a fila no Cloud Tasks, o worker no Cloud Run e a evidência no Cloud Storage. O contrato do coletor e do ranking não muda.

## Papéis

O ciclo de Issue é o do Ledger Flow 2.0.0: Product Analyst, Software Architect, Backend Engineer, Frontend Engineer, Tech Lead, QA Analyst e Technical Writer. Schema, coletores e infraestrutura entram nesses papéis, com a base em `knowledge/`. Produção segue `knowledge/02_regras-de-negocio/politicas-e-restricoes.md`.

## O que já está no repositório

A base local da [DEV-241](https://linear.app/white-space-001/issue/DEV-241/configurar-a-base-local-para-iniciar-a-implementacao) tem `apps/web`, `workers/collectors` e o projeto Firebase local `demo-comprice`. O schema do emulador em `dataconnect/schema/schema.gql` cobre usuários, famílias, catálogo, listas, supermercados e coletores. Depois de entrar, a tela local mostra família, catálogo e listas. A administração de supermercados aparece só para `users.systemAdmin`. O worker local processa a fila de coleta, inclusive os coletores do MVP, e grava evidência em `var/evidencias/`. O mapa das redes fica fora do Git. O projeto `comprice-dev` existe na conta, sem Cloud SQL ligado ao dia a dia.

## O que ainda não está no repositório

Pesquisa, comparador, histórico e deploy.
