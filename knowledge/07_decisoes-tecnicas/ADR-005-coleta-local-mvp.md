---
type: adr
id: ADR-005
titulo: Coleta local na validação do MVP
status: Aceito
data: 2026-12-16
autor: Comprice
decisores: [Vinicius Souza]
tags: [coletores, infra, mvp]
supersede:
supersedido_por:
---

# ADR-005 — Coleta local na validação do MVP

## Contexto e problema

O objetivo do Comprice é mostrar o menor preço presencial de Marília/SP que dê para justificar e rastrear. A esteira previa Cloud Tasks, Cloud Run e Cloud Storage já na plataforma de coleta. A conta atual não tem faturamento. Sem billing, Secret Manager, Cloud Run, Cloud Tasks e Cloud Storage de desenvolvimento não sobem. A validação do MVP não pode ficar parada esperando a nuvem.

## Forças em jogo

- Ranking só com origem, filial confirmada e modalidade presencial.
- Coletores independentes, falha isolada, evidência e pesquisa sob demanda.
- Sem CAPTCHA, login de supermercado ou outra proteção contornada.
- Sem credencial no Git.
- Infraestrutura gerenciada continua o alvo de produção, não o caminho obrigatório da validação local.
- Deploy e produção continuam exigindo aprovação explícita.

## Decisão

Na validação do MVP, a coleta roda nesta máquina. A pesquisa grava a execução no emulador. O worker local processa uma tarefa por filial, com retry, timeout, concorrência e idempotência. A evidência fica em disco local, fora do Git. O banco guarda só a referência. O comparador e o histórico leem o resultado no emulador.

Cloud Tasks, Cloud Run, Cloud Storage, Secret Manager, App Hosting e Cloud SQL de produção entram quando houver faturamento e pedido explícito de ambiente de nuvem ou de deploy. O projeto `comprice-dev` pode existir sem ser o caminho diário. O default local continua `demo-comprice`.

## Opções consideradas

### Opção 1: Coleta local com o mesmo contrato do MVP

Preserva origem, filial, evidência e ranking. Não depende de faturamento. Famílias reais ainda não usam o sistema na internet.

### Opção 2: Esperar a nuvem de desenvolvimento

Mantém o desenho original de Cloud Tasks, Cloud Run e Cloud Storage. Bloqueia coleta, pesquisa e comparação enquanto não houver billing.

### Opção 3: Preço manual sem coletor

Pode registrar evidência. Abandona a coleta automática do MVP.

## Justificativa

O objetivo depende de preço rastreável, não de Cloud Run. A coleta local entrega esse contrato agora. A nuvem permanece para produção.

## Consequências

- A plataforma de coleta, os coletores do MVP, a pesquisa, o comparador, o histórico e a revisão de segurança passam a fechar no emulador e no worker local.
- Evidência local não entra no Git.
- A DEV-254 deixa de bloquear a esteira. Nuvem de desenvolvimento e produção ficam para a Issue de deploy, com aprovação.
- Quando a coleta for para a nuvem, o contrato do coletor, a classificação e o ranking não mudam. Muda o runtime: fila, worker e arquivo.

## Conformidade

| Mecanismo | Descrição |
| --- | --- |
| Review | Diff que exige Cloud Tasks, Cloud Run ou Cloud Storage para fechar a validação local do MVP diverge desta ADR |
| Teste | Uma execução local termina com evidência e outra falha sem derrubar a primeira |
| Ranking | Preço sem origem, sem filial confirmada ou de delivery continua fora do ranking principal |
