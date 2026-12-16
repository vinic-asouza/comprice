# Desempenho e escalabilidade

A escala cresce com a região e com o número de coletas. O MVP não antecipa fila, cache ou mensageria de nuvem além do que a pesquisa sob demanda precisa.

- Consultas paginadas e índices por produto, filial e data.
- Coleta assíncrona. A requisição HTTP da tela não espera o Playwright.
- A execução local limita concorrência 2, timeout 30s e 3 tentativas, configuráveis em `collector_configs`.
- Cada execução é idempotente.
- Falha de um coletor não cancela as outras.
- Cache só com necessidade medida.
- Logs estruturados por pesquisa e por execução, com identificadores rastreáveis.
- Métricas de produção, quando o ambiente existir, usam Cloud Monitoring.

Os números locais da plataforma estão fechados. A prova dos coletores do MVP pode subir o timeout da execução quando a fonte pública exigir.
