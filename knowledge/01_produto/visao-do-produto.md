# Visão do produto

**Nome:** Comprice. Vale para o produto, o repositório e o projeto no Linear.  
**Fonte:** PRD v3.0  
**Região inicial:** Marília/SP, Brasil  
**Modalidade prioritária:** compras presenciais em supermercados físicos

O Comprice é uma aplicação web para criar listas de compras, pesquisar e comparar preços entre supermercados. A comparação usa preços verificáveis, a filial e as condições comerciais.

Famílias compartilham listas e pesquisas, acompanham o histórico de preços e comparam produtos equivalentes entre estabelecimentos.

Princípio central: o Comprice apresenta o menor preço que consegue justificar e rastrear.

## Objetivos

- Comparar preços de supermercados numa região definida.
- Identificar o menor preço por produto.
- Comparar o custo total de uma lista.
- Identificar a melhor combinação de supermercados.
- Compartilhar listas e pesquisas entre membros de uma família.
- Registrar histórico de preços.
- Diferenciar preços presenciais, regionais e de delivery.
- Apresentar evidências e grau de confiança.
- Automatizar a coleta por coletores independentes, um por supermercado.

## MVP

O MVP cobre compras presenciais em filiais físicas de Marília/SP.

Funcionalidades do MVP: cadastro e autenticação, famílias, compartilhamento de listas, catálogo (marcas, categorias e equivalências), supermercados e filiais, fontes de preço, listas, pesquisa manual, coleta independente, comparação de preços e do custo total, histórico, evidências e administração das integrações.

## Fora do escopo inicial

- Compra e pagamento dentro da aplicação.
- Integração com checkout.
- Pedidos de delivery.
- Automação de contas autenticadas nos supermercados.
- Contorno de CAPTCHA ou de outros mecanismos de proteção.
- Expansão nacional antes da validação em Marília.

## Diretriz

Aplicação orientada por dados confiáveis, coletores independentes, desenvolvimento assistido por agentes e segurança desde a fundação. A validação do MVP usa coleta local, evidência local e o emulador. Infraestrutura gerenciada de nuvem entra na produção, sem antecipar serviço que o módulo atual não usa.
