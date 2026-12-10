# Comprice

Aplicação web para listas de compras e comparação de preços presenciais entre supermercados. O menor preço exibido é o menor preço que dá para justificar e rastrear.

Região inicial: Marília/SP. Compra presencial em supermercados físicos.

O projeto adota o [Ledger Flow](https://github.com/vinic-asouza/ledger-flow) **2.0.0** (commit `4ac813584d0a72d00c61057682907069707bae3b`).

| Peça | Onde |
| --- | --- |
| Manifesto | `ledger-flow.yml` |
| Regra do produto | `.cursor/rules/projeto.mdc` |
| Papéis dos agentes | `.cursor/rules/` |
| Base de conhecimento | `knowledge/` |
| Linear | time `DEV`, projeto [Comprice](https://linear.app/white-space-001/project/comprice-6b3d876fde78) |

## Stack

Next.js, React, TypeScript e Tailwind no Firebase App Hosting. Identidade no Firebase Authentication, dados no Cloud SQL PostgreSQL via Firebase SQL Connect. Workers em Cloud Run, fila no Cloud Tasks, arquivos no Cloud Storage. Firestore não é o banco principal.

O código da aplicação ainda não está neste repositório. A visão, as regras, a arquitetura e as decisões estão em `knowledge/`.

`LICENSE` e `NOTICE` acompanham o material do Ledger Flow adotado aqui.

Módulos opcionais de UX/UI e documentação de usuário estão desligados. Credenciais de teste ficam em `.cursor/rules/test-credentials.mdc`, fora do Git.
