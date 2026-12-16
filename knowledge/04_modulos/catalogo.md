# Módulo — Catálogo

**Status:** consultável e editável na aplicação local.  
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

`products`, `brands`, `categories`, `product_equivalences`, `product_units`, no schema do SQL Connect. A unidade base é grama, mililitro ou unidade. O preço da embalagem e o preço por unidade ficam em `numeric` e só normalizam a embalagem: não são preço de filial e não entram no ranking. A equivalência guarda o tipo informado e não liga um produto a ele mesmo. Imagem, quando houver, é um caminho. Na validação do MVP, o arquivo fica em disco local. Em produção, no Cloud Storage.

## Telas

Depois de entrar, a tela mostra busca, detalhe, marcas, categorias e equivalências. O detalhe exibe a relação gravada. O preço da embalagem aparece como referência de normalização, não como preço de supermercado.
