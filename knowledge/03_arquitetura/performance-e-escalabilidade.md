# Desempenho e escalabilidade

A escala cresce com a região e com o número de coletas. O MVP não antecipa fila, cache ou mensageria além do que a pesquisa sob demanda precisa.

- Consultas paginadas e índices por produto, filial e data.
- Coleta assíncrona. A requisição HTTP da tela não espera o Playwright.
- Cloud Tasks limita concorrência, timeout e retry. A política numérica de retry ainda será definida na implementação.
- Cada tarefa é idempotente.
- Falha de um coletor não cancela as outras.
- Cache só com necessidade medida.
- Logs estruturados por pesquisa e por execução, com identificadores rastreáveis.
- Métricas por coletor, falha, recurso e histórico de deploy via Cloud Monitoring.

Limites de execução e concorrência dos workers Playwright, e o tamanho inicial do Cloud SQL, são validações pendentes do PRD. Não há número fechado neste documento.
