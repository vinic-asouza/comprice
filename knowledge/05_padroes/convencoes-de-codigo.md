# Convenções de código

O código de aplicação ainda não existe. As convenções abaixo já valem para a fundação.

- TypeScript em frontend, SQL Connect e workers.
- Next.js e React no frontend. Tailwind CSS na interface.
- Módulos de coletor independentes, um diretório por supermercado.
- Responsabilidades separadas: UI, operação de dados, worker e validação de negócio.
- Sem segredo no código. Configuração sensível vem do Secret Manager ou do ambiente local, fora do Git.
- Dinheiro não usa ponto flutuante binário.
- Identificadores de pesquisa e de execução atravessam logs e registros.
- Não contornar CAPTCHA, autenticação de supermercado ou outro controle de acesso.
- Gerenciador de pacotes: npm.

Os scripts da raiz estão em `knowledge/03_arquitetura/infraestrutura.md`. Novos comandos entram nesse mesmo `package.json`, sem um segundo gerenciador.

Acessibilidade e responsividade fazem parte do trabalho de frontend quando as telas existirem. Não há guia visual além do PRD.
