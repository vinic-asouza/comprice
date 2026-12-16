# Padrões de testes

Uma funcionalidade fecha quando atende o requisito, valida entrada, respeita permissão, tem teste apropriado, não quebra módulo existente, trata erro, atualiza documentação permanente se o contrato mudou, passa por review e não expõe credencial.

Coletor, além disso: origem identificável, filial e modalidade verificadas, preço normalizado, evidência registrada, falha isolada e nenhum contorno de proteção.

## Onde rodar

- Emuladores Firebase para autenticação e SQL Connect.
- Testes do frontend e, quando a tela existir, Playwright de interface. Esse Playwright não é o dos coletores.
- Workers exercitados localmente, inclusive falha de um coletor e evidência gravada fora do Git.
- Integração mais próxima da produção com PostgreSQL em Docker, se o emulador não cobrir o caso.

Lint e compilação fazem parte do fechamento. Não há runner escolhido ainda, porque o código ainda não existe.

QA no Ledger Flow usa `.cursor/rules/test-credentials.mdc`, que permanece fora do Git. As contas são deste produto, quando passarem a existir.
