# Módulo — Catálogo

**Status:** especificado, sem código  
**Responsabilidade:** produto, marca, categoria, unidade e equivalência.

## Faz

- Cadastro e busca de produtos.
- Marcas, categorias e status.
- Classificação em idêntico, equivalente, alternativo e não comparável.
- Normalização de unidade, embalagem e preço por unidade.

## Não faz

- Guardar preço de filial. Preço é resultado de pesquisa.
- Decidir sozinho que dois produtos diferentes são idênticos.

## Dados

`products`, `brands`, `categories`, `product_equivalences`, `product_units`. Imagem, quando houver, fica no Cloud Storage.

## Telas previstas

Busca, detalhe, marcas, categorias e equivalências.
