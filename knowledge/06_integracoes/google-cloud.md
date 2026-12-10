# Google Cloud

| Produto | Uso | Quando |
| --- | --- | --- |
| Cloud SQL PostgreSQL | Banco central | Fundação |
| Cloud Run | APIs complementares e workers | Com os coletores e as APIs que não cabem no frontend |
| Cloud Tasks | Fila da pesquisa, uma tarefa por supermercado ou filial | Com a primeira pesquisa |
| Cloud Storage | Evidências, encartes, PDFs e imagens | Com a primeira evidência |
| Secret Manager | Segredos de produção | Antes de qualquer credencial real |
| Cloud Logging | Logs de aplicação e de worker | Com o primeiro serviço implantado |
| Cloud Monitoring | Métricas, latência e recurso | Com o primeiro serviço implantado |
| Cloud Scheduler | Execução programada | Só se um módulo futuro precisar |
| Pub/Sub | Eventos | Só se um módulo futuro precisar |
| IAM | Contas de serviço de menor privilégio | Junto de cada serviço |

Região candidata: `southamerica-east1`, sujeita a compatibilidade com o SQL Connect.

CLI `gcloud` e o Google Cloud MCP cobrem consulta de Cloud Run, Cloud SQL, buckets, logs, métricas e IAM no que a ferramenta expuser. Cloud Tasks e Secret Manager podem ficar na CLI ou na API.
