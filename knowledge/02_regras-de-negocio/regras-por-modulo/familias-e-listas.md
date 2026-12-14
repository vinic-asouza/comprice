# Famílias, catálogo e listas

## Família

- O administrador cria a família, vira `ADMIN`, convida membros e define a localização.
- O membro lê a própria família. Convite e localização ficam com o administrador. Outras edições do membro ainda não estão fechadas.
- Listas, pesquisas e histórico visíveis são os da família.
- A checagem de associação à família acontece no backend e no SQL Connect.

## Catálogo

- Produto tem nome, marca, categoria, descrição, código de barras quando houver, unidade, quantidade da embalagem, imagem e status.
- Equivalência distingue idêntico, equivalente, alternativo e não comparável. O tipo gravado é o informado. Dois produtos diferentes não viram idênticos sozinhos, e um produto não recebe equivalência consigo mesmo.
- Embalagens diferentes do mesmo uso podem ser comparadas em proporção, com sinalização.
- A normalização converte a embalagem para grama, mililitro ou unidade e calcula o preço por unidade em decimal. Esse valor não é preço de filial. Quantidade mínima e arredondamento para embalagens inteiras entram no cálculo da lista, ainda não neste corte.

## Listas

- Criar, editar, excluir, compartilhar, incluir e remover produtos, alterar quantidade, marcar marca preferida e aceitar alternativas.
- O cálculo usa embalagens inteiras e o custo total necessário para a quantidade pedida.
- A lista pode ter pesquisas associadas.
