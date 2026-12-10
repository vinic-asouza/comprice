# Infraestrutura

| Camada | Tecnologia | Função |
| --- | --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS | Aplicação web |
| Hospedagem web | Firebase App Hosting | Deploy do Next.js, ligado ao GitHub, com ambientes e variáveis |
| Identidade | Firebase Authentication | E-mail e senha, recuperação, sessão, UID |
| Proteção do cliente | Firebase App Check | Chamadas vindas do app |
| Dados | Firebase SQL Connect | GraphQL e SDKs tipados sobre o PostgreSQL |
| Banco | Cloud SQL PostgreSQL | Persistência |
| Processamento | Cloud Run | APIs e workers em Docker |
| Filas | Cloud Tasks | Uma tarefa por supermercado ou filial, com retry, concorrência, timeout, autenticação entre serviços, idempotência e status |
| Arquivos | Cloud Storage | Evidências, capturas permitidas, encartes, PDFs e imagens |
| Segredos | Secret Manager | Credenciais e configuração sensível |
| Observabilidade | Cloud Logging e Cloud Monitoring | Logs, falhas, latência, recurso e execução de worker |
| Versão | Git e GitHub | Código, branches e review |

Cloud Scheduler e Pub/Sub constam como capacidade futura. Não entram na fundação.

Playwright dentro do worker é a biblioteca de coleta. O Playwright usado pelo agente para testar a interface é outra ferramenta e não substitui essa biblioteca.

## Ambientes

| Ambiente | Uso | Agente |
| --- | --- | --- |
| Local | Leitura, escrita, testes e execução | Livre no workspace |
| Desenvolvimento | Criar e alterar recurso | Permitido |
| Homologação | Teste e deploy controlado | Quando o ambiente existir |
| Produção | Leitura e diagnóstico | Escrita e deploy só com aprovação |

Cada ambiente tem projeto e configuração próprios.

## Região

Primeira opção a avaliar: `southamerica-east1`. Depende da disponibilidade e da compatibilidade entre SQL Connect e Cloud SQL.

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
| `npm run worker` | Sobe o pacote de workers, ainda sem coletor |

Construir a imagem do worker fica para quando o Docker estiver disponível. Não há script de deploy.

Gerenciador de pacotes: npm.

## MCPs de desenvolvimento

São ferramentas do Cursor, não componentes de produção.

| MCP | Uso |
| --- | --- |
| Firebase | Projetos, Auth, SQL Connect e App Hosting |
| Google Cloud | Cloud Run, Cloud SQL, Storage, Logging, Monitoring e IAM, no que a ferramenta cobrir |
| GitHub | Repositório, branches e pull requests |
| Playwright | Navegação e teste de interface |
| Context7 | Documentação atual de bibliotecas |

Cloud Tasks, Cloud Scheduler e Secret Manager podem ser operados por CLI, API ou SDK quando não houver ferramenta MCP adequada. A ferramenta precisa ser conferida na versão instalada. Escrita em produção continua sujeita a aprovação.

CLI complementares: `firebase`, `gcloud`, Docker, npm, Git e os SDKs oficiais.
