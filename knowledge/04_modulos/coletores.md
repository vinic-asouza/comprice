# Módulo — Coletores

**Status:** especificado, sem código  
**Responsabilidade:** buscar preços em fontes permitidas, normalizar, validar filial e modalidade e registrar evidência.

## Faz

- Um módulo por supermercado, em pasta própria.
- Preferir API estruturada apropriada; senão, dado público; senão, Playwright; encarte e PDF como complemento.
- Classificar `STORE_CONFIRMED`, `REGION_CONFIRMED` e `UNVERIFIED`.
- Isolar falha por execução.

## Não faz

- Contornar CAPTCHA, login ou outra proteção.
- Gravar credencial ou dado pessoal na evidência.
- Colocar preço não confirmado no ranking principal.
- Rodar dentro da requisição HTTP do frontend.

## Alvo de pastas

```text
workers/
└── collectors/
    ├── src/
    │   ├── core/
    │   ├── supermarkets/
    │   │   └── <rede>/
    │   ├── processors/
    │   └── index.ts
    └── Dockerfile
```

Hoje existem `workers/collectors/src/index.js` e o Dockerfile. `core/`, `supermarkets/` e `processors/` ainda não existem.

## Dados

`collector_configs`, `collector_executions`, `collector_execution_logs`, `collector_evidences`. Arquivos no Cloud Storage.

## Execução

Cloud Tasks entrega a tarefa. Cloud Run executa o container. Cada pesquisa e cada execução têm identificador próprio.

## Depende de

Supermercados, catálogo e a fila. Entrega resultado para pesquisa e histórico.
