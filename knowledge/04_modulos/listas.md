# Módulo — Listas

**Status:** persistido no emulador local. Ainda sem tela.  
**Responsabilidade:** lista de compras da família e os itens, quantidades, marca preferida e alternativas.

## Faz

- Criar, editar, excluir e compartilhar listas.
- Incluir e remover produtos e alterar quantidades.
- Calcular embalagens inteiras para atender à quantidade pedida.
- Apontar pesquisas associadas.

## Não faz

- Coletar preço.
- Comparar lojas. Isso é o módulo de pesquisa.

## Dados

`shopping_lists`, `shopping_list_items` e `shopping_list_item_alternatives`. A lista pertence à família. Membro lê e edita. Outra família não lê. A quantidade fica na unidade base. `packagesNeeded` é o menor inteiro de embalagens que cobre a quantidade. `targetCost` usa o preço de referência da embalagem e não é preço de loja.

## Telas previstas

Listagem, criação, edição, compartilhamento e gerenciamento de produtos.

## Depende de

Famílias e catálogo.
