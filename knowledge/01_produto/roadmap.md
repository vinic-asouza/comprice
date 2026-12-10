# Roadmap

Fonte: PRD v3.0, seções 2, 18 e 23. A ordem pode mudar por dependência. Estes códigos ainda não são Issues no Linear.

## Agora

Fundação técnica, antes dos módulos de produto:

1. Repositório e base local. O Git, o workspace npm, o Next.js e os emuladores locais existem desde a DEV-241. Não há projeto Firebase na nuvem.
2. Projetos Firebase de desenvolvimento e produção.
3. Firebase Authentication.
4. SQL Connect e PostgreSQL.
5. Primeiros schemas de usuários, famílias e supermercados.
6. Firebase Emulator Suite.
7. Regras do Cursor e MCPs de desenvolvimento.
8. Fluxo local validado de ponta a ponta.

Itens de fundação no backlog do PRD: PRC-001 a PRC-012. PRC-001 (criar o repositório) está feito. PRC-010 (regras do Cursor) está iniciado pela regra de projeto e por esta base.

## Em seguida

| Bloco | Itens do PRD | Resultado |
| --- | --- | --- |
| Usuários e famílias | PRC-013 a PRC-019 | Conta, sessão, perfil, família, convite e permissões |
| Catálogo e listas | PRC-020 a PRC-028 | Produtos, marcas, categorias, equivalências, busca e listas |
| Supermercados e coletores | PRC-029 a PRC-044 | Cadastro, fontes, workers, Cloud Run e Cloud Tasks |
| Pesquisa e comparação | PRC-045 a PRC-054 | Pesquisa sob demanda, progresso, normalização e melhor combinação |
| Histórico e administração | PRC-055 a PRC-063 | Histórico, dashboard, logs, arquivos, segurança, testes de integração e deploy de produção |

## Fora desta fase

Compra, pagamento, checkout, pedido de delivery, automação de contas autenticadas, contorno de proteção e expansão nacional. Cloud Scheduler e Pub/Sub só entram se um módulo precisar.

## Validar antes da implantação

Disponibilidade regional, compatibilidade SQL Connect e Cloud SQL, acesso dos workers ao SQL Connect administrativo, limites dos workers Playwright, tamanho inicial do Cloud SQL, backup, custo por ambiente, retenção de evidências, permissões familiares, MCPs disponíveis na versão do Cursor e escopo das contas de serviço.
