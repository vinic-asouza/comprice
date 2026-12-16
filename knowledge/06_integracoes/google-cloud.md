# Google Cloud

A validação do MVP não depende destes serviços. Eles entram com faturamento e com o pedido de ambiente de nuvem ou de produção.

| Produto | Uso | Quando |
| --- | --- | --- |
| Cloud SQL PostgreSQL | Banco central de nuvem | Ambiente de nuvem ou produção |
| Cloud Run | APIs complementares e workers | Produção da coleta |
| Cloud Tasks | Fila da pesquisa | Produção da pesquisa |
| Cloud Storage | Evidências, encartes, PDFs e imagens | Produção da evidência |
| Secret Manager | Segredos de produção | Antes de qualquer credencial real na nuvem |
| Cloud Logging | Logs de aplicação e de worker | Com o primeiro serviço implantado |
| Cloud Monitoring | Métricas, latência e recurso | Com o primeiro serviço implantado |
| Cloud Scheduler | Execução programada | Só se um módulo futuro precisar |
| Pub/Sub | Eventos | Só se um módulo futuro precisar |
| IAM | Contas de serviço de menor privilégio | Junto de cada serviço de nuvem |

Região: `southamerica-east1`, já disponível para o SQL Connect.

O projeto `comprice-dev` existe e está sem faturamento. Não é o caminho diário. CLI `gcloud` cobre consulta quando a nuvem for usada.
