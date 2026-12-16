# Banco de dados

PostgreSQL acessado pelo SQL Connect. Na validação do MVP, o banco é o PGlite do emulador. Cloud SQL de nuvem, quando existir, usa `southamerica-east1`, região já disponível para o SQL Connect.

O acesso de aplicação passa pelo Firebase SQL Connect. Operação administrativa e privilegiada usa integração de servidor, com identidade de serviço e permissão restrita.

## Requisitos

- Integridade referencial e chaves estrangeiras.
- Identificadores UUID.
- Índices por produto, filial e data.
- Transações.
- Dinheiro em `NUMERIC`/`DECIMAL`.
- Data com timezone.
- Histórico de alteração relevante.
- Backup. A estratégia de recuperação ainda está em aberto.
- Ambientes de desenvolvimento e produção separados.
- Controle de acesso por família.
- Referência a arquivo, não o binário no banco. Na validação do MVP, o arquivo fica em disco local. Em produção, no Cloud Storage.
- Resultado de pesquisa separado do histórico.

## Grupos de tabelas

| Grupo | Tabelas |
| --- | --- |
| Usuários e famílias | `users`, `families`, `family_members`, `family_location_settings` |
| Catálogo | `products`, `brands`, `categories`, `product_equivalences`, `product_units` |
| Supermercados | `supermarkets`, `supermarket_stores`, `supermarket_store_sources`, `supermarket_location_configs` |
| Listas | `shopping_lists`, `shopping_list_items`, `shopping_list_item_alternatives` |
| Pesquisas | `price_searches`, `price_search_stores`, `price_search_results`, `price_history`, `location_validations` |
| Coletores | `collector_configs`, `collector_executions`, `collector_execution_logs`, `collector_evidences` |

O UID do Firebase Authentication aponta para `users` no PostgreSQL. `users.systemAdmin` marca o administrador do sistema. O padrão é falso. O papel da família não promove esse campo.

Desenvolvimento local usa Firebase SQL Connect Emulator com PGlite. Quando o teste precisar de comportamento mais próximo da produção, usa PostgreSQL em Docker, conferindo a compatibilidade com o SQL Connect.

O schema versionado de usuários, famílias, catálogo, listas, supermercados e coletores está em `dataconnect/schema/schema.gql` e roda no emulador. Pesquisas e histórico ainda não estão nesse arquivo. Não há Cloud SQL de desenvolvimento ligado ao dia a dia.
