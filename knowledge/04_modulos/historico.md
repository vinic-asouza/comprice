# Módulo — Histórico

**Status:** implementado no backend e no frontend (caminho local)  
**Responsabilidade:** guardar preços passados com origem, condições e data, sem apresentá-los como atuais.

## Faz

- Persistir histórico separado do resultado corrente.
- Filtrar 7, 30, 60 e 90 dias.
- Manter origem e condições de cada preço.
- Expor data de coleta e status de atualidade.

## Não faz

- Substituir o resultado atual por um preço antigo.
- Descartar a evidência de origem.

## Dados

`price_history`, ligado ao produto, à filial e à execução que originou o preço.

## Telas previstas

Histórico dentro do comparador, no emulador durante a validação do MVP.

## Depende de

Pesquisa e coletores.
