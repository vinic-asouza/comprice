# Infraestrutura

A validação do MVP usa o ambiente local. A tabela abaixo separa o caminho atual do alvo de produção.

| Camada | Validação do MVP | Produção, quando aprovada |
| --- | --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS | Firebase App Hosting |
| Identidade | Firebase Authentication no emulador | Firebase Authentication |
| Proteção do cliente | App Check de debug | Firebase App Check |
| Dados | SQL Connect no emulador | Firebase SQL Connect |
| Banco | PGlite | Cloud SQL PostgreSQL |
| Processamento | Worker local, Playwright no coletor | Cloud Run e Docker |
| Fila | Uma execução por filial, persistida no emulador | Cloud Tasks |
| Arquivos | Disco local, fora do Git | Cloud Storage |
| Segredos | Ambiente local, fora do Git | Secret Manager |
| Observabilidade | Log local por pesquisa e execução | Cloud Logging e Cloud Monitoring |
| Versão | Git e GitHub | Git e GitHub |

Cloud Scheduler e Pub/Sub constam como capacidade futura. Não entram na fundação.

Playwright dentro do worker é a biblioteca de coleta. O Playwright usado pelo agente para testar a interface é outra ferramenta e não substitui essa biblioteca.

## Ambientes

| Ambiente | Uso | Agente |
| --- | --- | --- |
| Local | Leitura, escrita, testes, coleta e execução do MVP | Livre no workspace |
| Desenvolvimento na nuvem | Adiado até haver faturamento e pedido explícito | Não bloqueia a validação local |
| Homologação | Teste e deploy controlado | Quando o ambiente existir |
| Produção | Leitura e diagnóstico | Escrita e deploy só com aprovação |

O projeto `comprice-dev` existe e não é o default local. Produção, quando existir, usa projeto próprio.

## Região

`southamerica-east1` está disponível para o SQL Connect. Cloud SQL de nuvem só será criado quando o ambiente de nuvem for pedido.

## Desenvolvimento local

Node.js, TypeScript, Next.js, Firebase CLI, Firebase Emulator Suite, emulador do SQL Connect, PGlite, Docker, Playwright, Git, GitHub e Cursor.

Scripts na raiz, a partir da DEV-241:

| Script | Uso |
| --- | --- |
| `npm install` | Dependências do workspace |
| `npm run dev` | Next.js |
| `npm run lint` | Lint da web e sintaxe do worker |
| `npm test` | Testes locais, sem emulador |
| `npm run build` | Compila a aplicação |
| `npm run emulators` | Auth e SQL Connect com PGlite. Postgres do emulador na porta 9939 |
| `npm run sdk` | Gera o SDK do conector local |
| `npm run worker` | Worker local da coleta |
| `npm run worker:once` | Processa a fila local e encerra |
| `node scripts/collection-platform.mjs` | Com os emuladores no ar, prova sucesso com evidência e falha isolada |
| `node scripts/mvp-collectors.mjs` | Com os emuladores e o mapa local, prova os coletores do MVP |

A evidência local fica em `var/evidencias/`, fora do Git. O mapa dos coletores do MVP fica em `var/mvp-coletores.json`, também fora do Git. Construir a imagem do worker fica para quando o Docker e a produção precisarem. Não há script de deploy.

Gerenciador de pacotes: npm.

## MCPs de desenvolvimento

São ferramentas do Cursor, não componentes de produção.

| MCP | Uso |
| --- | --- |
| Firebase | Projetos, Auth, SQL Connect e App Hosting |
| Google Cloud | Consulta dos serviços GCP, quando o ambiente de nuvem for usado |
| GitHub | Repositório, branches e pull requests |
| Playwright | Navegação e teste de interface |
| Context7 | Documentação atual de bibliotecas |

A ausência de um MCP não bloqueia o uso do serviço pela CLI oficial. Escrita em produção continua sujeita a aprovação.

CLI complementares: `firebase`, `gcloud`, Docker, npm, Git e os SDKs oficiais.
