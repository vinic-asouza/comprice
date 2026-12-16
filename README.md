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

A visão, as regras, a arquitetura e as decisões estão em `knowledge/`. A aplicação web em `apps/web` abre o acesso e, depois de entrar, a família e o catálogo: busca, detalhe, marcas, categorias e equivalências. Listas e pesquisa ainda não estão na interface.

## Desenvolvimento local

Requer Node.js 24. O gerenciador é o npm.

```bash
npm install
npm run dev
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | Sobe o Next.js |
| `npm run lint` | Lint da web e checagem de sintaxe do worker |
| `npm test` | Testes locais, sem emulador e sem browser |
| `npm run build` | Compila a aplicação |
| `npm run emulators` | Auth e SQL Connect, com PGlite, no projeto `demo-comprice` |
| `node scripts/auth-session.mjs` | Com os emuladores no ar, prova cadastro, login e o vínculo do UID |
| `npm run sdk` | Gera o SDK do SQL Connect a partir do schema local |
| `npm run worker` | Sobe o pacote de workers, ainda sem coletor |
| `npm run test:e2e` | Playwright, depois de `npx playwright install` |

O PostgreSQL do emulador escuta na porta 9939, não na 5432. Dados locais ficam em `.dataconnect/`, fora do Git. Não há projeto Firebase nem Cloud SQL na nuvem. Deploy não faz parte desta base.

`LICENSE` e `NOTICE` acompanham o material do Ledger Flow adotado aqui.

Módulos opcionais de UX/UI e documentação de usuário estão desligados. Credenciais de teste ficam em `.cursor/rules/test-credentials.mdc`, fora do Git.
