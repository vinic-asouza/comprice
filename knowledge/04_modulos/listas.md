# Módulo — Listas

**Status:** montável na aplicação local.  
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

## Telas

Depois de entrar e ter família, a tela lista, cria, renomeia e exclui a lista. O item mostra a quantidade na unidade base, as embalagens, o custo-alvo e a alternativa. A tela aceita kg, g, l, ml ou un e grava na unidade base. O membro vê a mesma lista da família. Pesquisa continua fora desta tela.

## Depende de

Famílias e catálogo.
