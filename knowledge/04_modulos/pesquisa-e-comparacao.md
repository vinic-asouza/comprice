# Módulo — Pesquisa e comparação

**Status:** implementado no backend e no frontend (caminho local)  
**Responsabilidade:** pedido manual de pesquisa, acompanhamento e comparação dos resultados válidos.

## Faz

- Abrir pesquisa a partir de uma lista, com supermercados, filiais, marca e alternativas.
- Mostrar progresso.
- Comparar por produto e por supermercado.
- Calcular custo total com embalagens inteiras.
- Sugerir a melhor combinação de lojas.

## Não faz

- Inventar preço sem evidência.
- Tratar delivery como presencial.
- Disparar a coleta dentro da requisição da página.

## Dados

`price_searches`, `price_search_stores`, `price_search_results`, `location_validations`.

## Telas previstas

Pesquisa em andamento, resultados por produto, resultados por supermercado, melhor combinação e evidências. A validação do MVP usa o emulador e a coleta local.

## Depende de

Listas, supermercados e coletores.
