# Padrões de Git

Repositório: https://github.com/vinic-asouza/comprice

## Branches

| Papel | Branch |
| --- | --- |
| Base de feature e base de pull request | `main` |
| Produção | `main` |

`main` é a base dos pull requests e a branch de produção. Um PR para `main` é um PR para produção e exige release note quando `releases.enabled` estiver em uso.

## Commits

- Mensagem em português.
- A primeira linha diz o motivo da mudança.
- Corpo opcional, em uma ou duas frases, quando o motivo não cabe na primeira linha.
- Não usar mensagem vazia nem só o nome do arquivo.

## Pull request

- Um PR por Issue, aberto em `In Progress`, com base `main`.
- Review do Tech Lead e QA seguem o Ledger Flow.
- Merge só com confirmação explícita no chat.
- Deploy não acompanha o merge. Firebase App Hosting é o destino previsto do frontend, e o deploy continua manual até pedido explícito.

## O que não entra no Git

- `.cursor/rules/test-credentials.mdc`
- Credenciais, arquivos `.env` com segredo e chave de conta de serviço.
