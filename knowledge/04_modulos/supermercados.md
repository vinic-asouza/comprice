# Módulo — Supermercados

**Status:** persistido no emulador local. O administrador do sistema cadastra rede, filial e fonte na tela.  
**Responsabilidade:** rede, filial física, fonte de preço e configuração de localização.

## Faz

- Cadastro manual de rede, URL oficial, URL de produtos, cidade, estado, país, filial, endereço, CEP, observações e fontes adicionais.
- Separar rede, filial, fonte, configuração do coletor e execução.
- Assistente de integração com os estados `PENDING_VALIDATION`, `DISCOVERING`, `COLLECTOR_REQUIRED`, `TESTING`, `ACTIVE`, `INACTIVE` e `ERROR`.

## Não faz

- Tratar o cadastro de URL como coletor pronto.
- Contornar proteção ou autenticação na descoberta de fontes.
- Confundir rede com filial.

## Dados

`supermarkets`, `supermarket_stores`, `supermarket_store_sources` e `supermarket_location_configs`, no schema do SQL Connect. A fonte nasce em `PENDING_VALIDATION`. Rede e filial são registros distintos. A configuração de localização fica na filial e não trata o CEP como prova da loja. A execução da coleta fica nas tabelas do módulo de coletores.

## Depende de

Administração do sistema para o cadastro. Coletores consomem a configuração. A leitura, o cadastro e o avanço de estado exigem `users.systemAdmin`. A tela não oferece `ACTIVE`, e o avanço manual também recusa esse estado. Cadastrar a URL não executa coletor.
