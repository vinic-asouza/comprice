# Módulo — Supermercados

**Status:** especificado, sem código  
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

`supermarkets`, `supermarket_stores`, `supermarket_store_sources`, `supermarket_location_configs`.

## Depende de

Administração do sistema para o cadastro. Coletores consomem a configuração.
