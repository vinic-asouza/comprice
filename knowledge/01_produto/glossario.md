# Glossário

| Termo | Significado |
| --- | --- |
| Comprice | Nome do produto, do repositório e do projeto no Linear. |
| Família | Grupo que compartilha listas, pesquisas e histórico. |
| Filial | Loja física de uma rede, com endereço próprio. |
| Rede | Marca do supermercado, distinta da filial. |
| Fonte de preços | Origem pública de onde um preço pode ser lido: API, página, encarte ou PDF. |
| Coletor | Módulo independente que busca preços de um supermercado. |
| Modalidade presencial | Preço de compra na loja física. É a modalidade do ranking principal. |
| Delivery | Preço de canal de entrega. Não substitui o presencial. |
| `STORE_CONFIRMED` | Preço confirmado na filial física. Entra no ranking principal. |
| `REGION_CONFIRMED` | Preço da região de Marília, sem confirmação da filial. Aparece em seção separada. |
| `UNVERIFIED` | Localização ou modalidade sem evidência suficiente. Fica fora do ranking principal. |
| Produto idêntico | Mesmo produto. Pode ser comparado diretamente. |
| Produto equivalente | Atende ao mesmo uso e pode ser comparado com sinalização, inclusive em proporção de embalagem. |
| Produto alternativo | Opção aceitável definida na lista. Não é tratado como idêntico. |
| Produto não comparável | Não entra na comparação como se fosse o mesmo item. |
| Preço por unidade | Preço normalizado por peso, volume ou unidade, distinto do preço da embalagem. |
| Evidência | Registro rastreável da coleta: origem, horário, método, filial, modalidade e dados extraídos. Na validação do MVP, o arquivo fica em disco local. |
| Confiança | Grau com que o resultado pode entrar na comparação, derivado da validação. |
| SQL Connect | Camada Firebase de schema, queries, mutations e autorização sobre o PostgreSQL. |
| Pesquisa | Pedido manual do usuário para cotar uma lista. |

Estados do assistente de integração: `PENDING_VALIDATION`, `DISCOVERING`, `COLLECTOR_REQUIRED`, `TESTING`, `ACTIVE`, `INACTIVE`, `ERROR`.
