# Módulo — Administração

**Status:** o cadastro de rede, filial e fonte já tem tela local. Coletor, teste e `ACTIVE` ainda não.  
**Responsabilidade:** operação das integrações pelo administrador do sistema.

## Faz

- Cadastro de supermercados, filiais e fontes.
- Configuração de coletores, testes de integração, ativação e desativação.
- Consulta de execuções, logs e evidências.
- Administração de categorias, marcas e equivalências.
- Acompanhamento operacional de falhas.

## Não faz

- Abrir essas operações ao membro da família.
- Aprovar sozinho mudança de IAM ou deploy de produção.

## Telas previstas

Supermercados, filiais, fontes, coletores, execuções, logs, evidências e testes de integração. Dashboard do usuário fica na área da família; o dashboard operacional deste módulo é o de integrações. Na validação do MVP, logs e evidências são locais.

## Depende de

Supermercados, coletores e catálogo. Cloud Logging e Cloud Storage entram com a nuvem.

O papel fica em `users.systemAdmin` e não vem do `ADMIN` da família. A promoção de uma conta fica fora da tela. No emulador local, a prova marca a conta de teste sem gravar credencial no Git.
