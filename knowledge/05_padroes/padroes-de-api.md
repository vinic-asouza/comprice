# Padrões de API

- Operação de dados do frontend é declarada no Firebase SQL Connect, com SDK tipado.
- Cada operação declara a autorização. O UID autenticado não basta: a operação verifica a permissão e a família.
- Validação de entrada e regra de negócio não ficam só no conector.
- Operação administrativa e de worker usa integração de servidor e conta de serviço.
- API complementar em Cloud Run só para o que não deve rodar na requisição do Next.js.
- Coleta não é endpoint síncrono da tela. O cliente cria a pesquisa e acompanha o progresso.
- Erros de coleta ficam na execução daquele coletor, com motivo, sem derrubar as outras tarefas.
- Paginação nas listagens.
- Contrato de resposta do coletor é único: origem, filial, modalidade, preços normalizados, validação e evidência.
