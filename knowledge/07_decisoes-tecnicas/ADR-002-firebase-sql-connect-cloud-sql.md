---
type: adr
id: ADR-002
titulo: Firebase, SQL Connect e Cloud SQL
status: Aceito
data: 2026-12-10
autor: PRD Comprice v3.0
decisores: [PRD v3.0]
tags: [arquitetura, banco-de-dados, infra]
supersede:
supersedido_por:
---

# ADR-002 — Firebase, SQL Connect e Cloud SQL

## Contexto e problema

O produto precisa de conta de usuário, aplicação web, dados relacionais com integridade e um caminho tipado para o frontend, sem operar banco e hospedagem à mão desde o primeiro módulo.

## Forças em jogo

- Integridade referencial, transação e dinheiro decimal.
- Autorização por operação, não só na tela.
- Ambientes isolados e serviços gerenciados.
- Não antecipar fila ou mensageria que o módulo ainda não usa.

## Decisão

Firebase é a plataforma de aplicação. Cloud SQL PostgreSQL é o banco central. Firebase SQL Connect é a camada de schema, query, mutation, SDK e autorização. Authentication identifica pelo UID. App Check protege o cliente. App Hosting publica o Next.js. Firestore não é o banco principal.

Cloud Run, Cloud Tasks, Cloud Storage, Secret Manager, Cloud Logging e Cloud Monitoring entram na função descrita em `knowledge/03_arquitetura/infraestrutura.md`. Cloud Scheduler e Pub/Sub ficam de fora até um módulo precisar.

## Opções consideradas

### Opção 1: Firestore como banco principal

Encaixa no ecossistema Firebase. Não entrega o modelo relacional, as chaves e o dinheiro decimal que a comparação exige.

### Opção 2: PostgreSQL via SQL Connect (escolhida)

Mantém o banco relacional e o acesso tipado a partir do Firebase. Exige validar região e compatibilidade de versões antes da implantação.

## Justificativa

Listas, equivalências, filiais e histórico são relacionais. O PRD fecha SQL Connect como camada e PostgreSQL como persistência.

## Consequências

- A região `southamerica-east1` é a primeira candidata, não uma região já comprovada.
- O acesso administrativo dos workers ao SQL Connect ainda será detalhado.
- Projetos Firebase de desenvolvimento e produção serão separados.
- O schema ainda não está no repositório.

## Conformidade

| Mecanismo | Descrição |
| --- | --- |
| Revisão de arquitetura | Novo banco ou uso de Firestore como fonte principal da aplicação diverge desta ADR |
| Schema | Dinheiro em `NUMERIC`/`DECIMAL` e datas com timezone |
