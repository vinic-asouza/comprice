# Segurança

## Identidade e permissão

- Cadastro, login por e-mail e senha, recuperação de senha e sessão ficam no Firebase Authentication.
- O UID liga o usuário ao registro em `users`. No emulador, `EnsureCurrentUser` grava `auth.uid`. O App Check de debug fica no cliente e ainda não é exigido pelo SQL Connect.
- A listagem geral de usuários não é pública. Família, convite, localização e lista só passam pela associação no SQL Connect.
- Cadastro, listagem e avanço de estado de supermercado exigem `users.systemAdmin`. O administrador da família não ganha esse acesso. O cliente não promove a própria conta.
- Firebase App Check protege chamadas do cliente.
- Autorização por operação no SQL Connect, mais a checagem de associação à família.
- Workers e APIs de servidor usam identidade restrita. Conta de serviço de menor privilégio entra com o ambiente de nuvem.
- A interface não é o único lugar que verifica permissão.

## Segredos e evidências

- Secret Manager para segredo de produção, quando o ambiente de nuvem existir. No caminho local, o segredo fica no ambiente, fora do Git.
- Nada de credencial no código, no Git ou em arquivo versionado. O arquivo local de teste do Ledger Flow continua fora do Git.
- O frontend não recebe credencial de serviço.
- Evidência de coleta não carrega credencial, dado pessoal nem segredo.
- Operação administrativa fica protegida.
- No caminho local, logs estruturados por `searchId` e `executionId` ficam em `var/logs/collectors.ndjson` (fora do Git) com redação automática de chaves sensíveis, e a inspeção de execuções, logs e evidências na interface exige `users.systemAdmin`.

## Agentes

- Sem credencial administrativa irrestrita.
- Sem exclusão destrutiva sem aprovação.
- Sem migration destrutiva automática.
- Sem mudança de IAM de produção sem aprovação.
- Sem deploy de produção sem autorização. O Ledger Flow também exige pedido explícito de deploy.
- Sem acesso irrestrito aos dados das famílias.
- Sem acesso irrestrito ao banco de produção por MCP.

## Isolamento

O dia a dia usa o emulador `demo-comprice`. O projeto `comprice-dev` não é o default local. Produção, quando existir, usa projeto próprio. O agente e a aplicação local não alcançam produção por configuração compartilhada.
