# API

Não há REST público como camada principal de dados. O frontend usa operações declaradas no Firebase SQL Connect: schema, queries, mutations e SDKs tipados, com Firebase Authentication e autorização por operação.

SQL Connect não substitui validação de negócio no backend.

## Quem chama o quê

| Cliente | Acesso |
| --- | --- |
| Next.js | Operações SQL Connect expostas ao frontend, com App Check |
| Worker local | Integração de servidor no emulador, com permissão restrita |
| Administrador do sistema | Operações de supermercado no SQL Connect, conferidas por `users.systemAdmin` |

O worker fica com o que não cabe numa requisição normal do frontend: coleta, processador de execução e serviço auxiliar. Em produção, esse papel passa ao Cloud Run.

Coleta demorada não roda dentro do HTTP que atende a tela. O fluxo é pesquisa persistida, execução por filial e worker local.

## Contrato de coleta

O worker recebe o contexto da filial e devolve resultado padronizado, já com origem, filial, modalidade, preço normalizado e evidência. O núcleo local vive em `workers/collectors/src/core/`: factory, validador de localização, normalizador de preço e evidência. A escrita da fila fica em operações `NO_ACCESS`. A leitura administrativa exige `users.systemAdmin`.

## Consultas

Listagens paginadas. Índice cobre os filtros de produto, filial e data. Cache só quando houver um caso medido.
