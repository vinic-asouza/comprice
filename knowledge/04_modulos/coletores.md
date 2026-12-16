# Módulo — Coletores

**Status:** plataforma local no emulador, com coletor próprio por rede do MVP.  
**Responsabilidade:** buscar preços em fontes permitidas, normalizar, validar filial e modalidade e registrar evidência.

## Faz

- Um módulo por supermercado, em pasta própria.
- Preferir API estruturada apropriada; senão, dado público; senão, Playwright; encarte e PDF como complemento.
- Classificar `STORE_CONFIRMED`, `REGION_CONFIRMED` e `UNVERIFIED`.
- Isolar falha por execução.
- Rodar na validação do MVP como worker local.

## Não faz

- Contornar CAPTCHA, login ou outra proteção.
- Gravar credencial ou dado pessoal na evidência.
- Colocar preço não confirmado no ranking principal.
- Rodar dentro da requisição HTTP do frontend.
- Exigir Cloud Tasks, Cloud Run ou Cloud Storage para fechar a validação local.

## Pastas

```text
workers/
└── collectors/
    ├── src/
    │   ├── core/
    │   ├── supermarkets/
    │   │   ├── example/
    │   │   ├── mvp-1/
    │   │   ├── mvp-2/
    │   │   └── mvp-3/
    │   ├── processors/
    │   │   └── index.js
    └── Dockerfile
```

O núcleo local tem factory, validador de localização, normalizador de preço e evidência em disco. Os coletores `example-success` e `example-fail` provam o contrato. Cada rede do MVP tem módulo próprio com chave opaca. O mapa de URLs e filiais fica em `var/mvp-coletores.json`, fora do Git. A coleta respeita `robots.txt` e não contorna proteção.

## Dados

`collector_configs`, `collector_executions`, `collector_execution_logs`, `collector_evidences`. Na validação do MVP, o arquivo da evidência fica em `var/evidencias/`, fora do Git. O banco guarda a referência.

## Execução

A fila é `collector_executions` no emulador. O worker local processa uma tarefa por filial, com timeout 30s, 3 tentativas e concorrência 2, configuráveis. Cada execução tem identificador próprio. `searchId` fica opcional até a pesquisa existir. Em produção, Cloud Tasks e Cloud Run podem assumir o mesmo contrato.

A prova da plataforma é `node scripts/collection-platform.mjs`. A prova dos coletores do MVP é `node scripts/mvp-collectors.mjs`, com os emuladores no ar e o mapa local presente. Preço de delivery ou sem filial confirmada fica fora do ranking principal.

## Depende de

Supermercados, catálogo e a fila local. Entrega resultado para pesquisa e histórico.
