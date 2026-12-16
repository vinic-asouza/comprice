---
type: adr
id: ADR-003
titulo: Coletores independentes com Playwright
status: Aceito
data: 2026-12-10
autor: PRD Comprice v3.0
decisores: [PRD v3.0]
tags: [coletores, infra]
supersede:
supersedido_por:
---

# ADR-003 — Coletores independentes com Playwright

## Contexto e problema

Cada supermercado publica preço de um jeito. A coleta precisa falhar isoladamente, guardar evidência e preferir fonte estruturada quando ela existir, sem furar proteção do site.

## Forças em jogo

- Fontes diferentes por rede.
- Playwright como automação padrão quando a navegação for necessária.
- Nenhuma credencial de cliente do supermercado.
- A tela do usuário não pode esperar o browser da coleta.

## Decisão

Cada supermercado tem um coletor próprio. A ordem de fonte é API pública apropriada, dado público do site, Playwright e, por último, encarte ou PDF. Toda execução registra origem e evidência. CAPTCHA, autenticação e outras proteções não são contornadas. O runtime da validação do MVP é local, conforme a ADR-005. Cloud Run e Cloud Tasks ficam para produção.

## Opções consideradas

### Opção 1: Um coletor genérico orientado só pela URL

Menos código no início. Não dá conta de página, API e encarte diferentes, e uma falha tende a virar comportamento global.

### Opção 2: Módulo por supermercado (escolhida)

Mais implementação por rede. Isola falha, fonte e evidência.

## Justificativa

Cada rede publica preço de um jeito e não há um contrato público único. A separação por supermercado é obrigatória.

## Consequências

- A árvore `workers/collectors/src/core/` ainda será criada.
- Retry, concorrência e timeout terão números na implementação. O requisito de idempotência e de falha isolada já vale.
- O Playwright do worker não é o Playwright MCP usado para testar a interface.
- Empacotar o worker em Docker e executá-lo no Cloud Run não é condição para validar o MVP.

## Conformidade

| Mecanismo | Descrição |
| --- | --- |
| Teste do coletor | Falha de um supermercado não cancela os outros |
| Review | Diff que contorna CAPTCHA ou login de supermercado não entra |
| Evidência | Execução sem origem e sem classificação de localização não alimenta o ranking principal |
