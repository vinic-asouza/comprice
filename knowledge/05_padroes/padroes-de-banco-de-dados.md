# Padrões de banco de dados

- PostgreSQL no Cloud SQL. Firestore não é o banco principal.
- UUID, chave estrangeira e integridade referencial.
- `NUMERIC`/`DECIMAL` para dinheiro.
- `timestamptz` para datas.
- Índice para busca por produto, filial e data.
- Resultado corrente de pesquisa e histórico em tabelas diferentes.
- Arquivo representado por referência e metadado. O binário fica no Cloud Storage.
- Migration destrutiva não roda sem aprovação.
- Schema de desenvolvimento e de produção são isolados.
- Local: emulador SQL Connect com PGlite. PostgreSQL em Docker quando o teste precisar chegar mais perto da produção.
- O DDL ainda não está no repositório. Os grupos de tabelas estão em `knowledge/03_arquitetura/banco-de-dados.md`.
