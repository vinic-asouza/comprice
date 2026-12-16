# Padrões de banco de dados

- PostgreSQL acessado pelo SQL Connect. Firestore não é o banco principal. Cloud SQL entra com a nuvem.
- UUID, chave estrangeira e integridade referencial.
- `NUMERIC`/`DECIMAL` para dinheiro.
- `timestamptz` para datas.
- Índice para busca por produto, filial e data.
- Resultado corrente de pesquisa e histórico em tabelas diferentes.
- Arquivo representado por referência e metadado. Na validação do MVP, o binário fica em disco local. Em produção, no Cloud Storage.
- Migration destrutiva não roda sem aprovação.
- Schema local e de produção são isolados.
- Local: emulador SQL Connect com PGlite. PostgreSQL em Docker quando o teste precisar chegar mais perto da produção.
- O schema versionado está em `dataconnect/schema/schema.gql`. Os grupos de tabelas estão em `knowledge/03_arquitetura/banco-de-dados.md`.
