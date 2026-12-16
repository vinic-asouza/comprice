# Desempenho e escalabilidade

A escala cresce com a região e com o número de coletas. O MVP não antecipa fila, cache ou mensageria de nuvem além do que a pesquisa sob demanda precisa.

- Consultas paginadas e índices por produto, filial e data.
- Coleta assíncrona. A requisição HTTP da tela não espera o Playwright.
- A execução local limita concorrência, timeout e retry. A política numérica ainda será definida na implementação.
- Cada execução é idempotente.
- Falha de um coletor não cancela as outras.
- Cache só com necessidade medida.
- Logs estruturados por pesquisa e por execução, com identificadores rastreáveis.
- Métricas de produção, quando o ambiente existir, usam Cloud Monitoring.

Limites de execução e concorrência dos workers Playwright são validações pendentes. Não há número fechado neste documento.
