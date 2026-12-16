# Roadmap

Fonte: PRD v3.0, seções 2, 18 e 23. A ordem pode mudar por dependência. A validação do MVP segue o caminho local da ADR-005.

## Agora

Fundação técnica já entregue no local:

1. Repositório e base local. Git, workspace npm, Next.js e emuladores existem desde a DEV-241.
2. Schema, autenticação, famílias, catálogo, listas e supermercados no emulador.
3. Projeto `comprice-dev` criado, sem faturamento e sem Cloud SQL no dia a dia.

A nuvem de desenvolvimento não bloqueia a coleta. Sem billing, Secret Manager, Cloud Run, Cloud Tasks e Cloud Storage de desenvolvimento não entram agora.

## Em seguida

| Bloco | Resultado |
| --- | --- |
| Plataforma de coleta local | Contrato, fila no emulador, worker local, evidência em disco e falha isolada |
| Coletores do MVP | Um módulo por rede, com origem, filial, modalidade e evidência |
| Pesquisa e comparação | Pedido manual, ranking rastreável, custo total e combinação de lojas |
| Histórico | Preços passados com data, sem aparecer como atuais |
| Segurança e observabilidade locais | Log por execução, evidência consultável e isolamento por família |
| Deploy de produção | Só com faturamento e aprovação explícita. Aí entram App Hosting, Cloud SQL, Cloud Tasks, Cloud Run, Cloud Storage e Secret Manager |

## Fora desta fase

Compra, pagamento, checkout, pedido de delivery, automação de contas autenticadas, contorno de proteção e expansão nacional. Cloud Scheduler e Pub/Sub só entram se um módulo precisar.

## Validar antes da implantação

Caminho local de ponta a ponta, limites dos workers Playwright, backup, custo por ambiente, retenção de evidências, permissões familiares e escopo das contas de serviço de produção.
