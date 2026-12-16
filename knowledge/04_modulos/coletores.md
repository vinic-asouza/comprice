# Módulo — Coletores

**Status:** especificado, sem código de coleta  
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

## Alvo de pastas

```text
workers/
└── collectors/
    ├── src/
    │   ├── core/
    │   ├── supermarkets/
    │   │   └── <rede>/
    │   ├── processors/
    │   │   └── index.ts
    └── Dockerfile
```

Hoje existem `workers/collectors/src/index.js` e o Dockerfile. `core/`, `supermarkets/` e `processors/` ainda não existem.

## Dados

`collector_configs`, `collector_executions`, `collector_execution_logs`, `collector_evidences`. Na validação do MVP, o arquivo da evidência fica em `var/evidencias/`, fora do Git. O banco guarda a referência.

## Execução

A pesquisa grava uma execução por filial. O worker local processa a fila, com retry, timeout, concorrência e idempotência. Cada pesquisa e cada execução têm identificador próprio. Em produção, Cloud Tasks e Cloud Run podem assumir o mesmo contrato.

## Depende de

Supermercados, catálogo e a fila local. Entrega resultado para pesquisa e histórico.
