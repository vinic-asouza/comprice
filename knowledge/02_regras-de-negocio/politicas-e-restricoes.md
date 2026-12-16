# Políticas e restrições

## Produto

- Região inicial: Marília/SP. Sem expansão nacional antes dessa validação.
- Modalidade prioritária: compra presencial em loja física.
- O produto não vende, não paga e não faz pedido de delivery.
- Não integra checkout.
- Não automatiza contas autenticadas nos sites dos supermercados.
- Não contorna CAPTCHA nem outro mecanismo de proteção. A descoberta de fontes segue a mesma restrição.

## Dados

- Segredos de produção ficam no Secret Manager, quando o ambiente de nuvem existir. No caminho local, o segredo fica no ambiente. Código, GitHub e arquivos versionados não guardam credencial.
- Evidências não guardam credencial, dado pessoal nem segredo.
- O banco guarda referência e metadado de arquivo. Na validação do MVP, o binário fica em disco local, fora do Git. Em produção, no Cloud Storage.
- Não armazenar dado pessoal que a função não precise.
- O caminho local, a homologação (quando existir) e a produção são isolados. O dia a dia não acessa produção por acidente.

## Acesso

- Firebase Authentication identifica. Não autoriza.
- Cada operação protegida verifica a permissão e a associação à família.
- Workers usam identidade de serviço, com o menor privilégio.
- Operação administrativa de produção, mudança de IAM, migration destrutiva, exclusão destrutiva e deploy de produção exigem aprovação explícita.
- O agente de desenvolvimento lê e diagnostica produção. Escrita e deploy em produção só com autorização.

## Ainda em aberto no PRD

Política de retenção de evidências, matriz fina de permissões familiares, custo por ambiente, backup e recuperação, e dimensionamento inicial do Cloud SQL. Não foram fechados aqui.
