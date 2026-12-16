# Jornadas de usuário

As jornadas abaixo saem do PRD v3.0. Acesso, família, catálogo, lista e o cadastro de supermercado já têm tela local.

## Entrar e organizar a família

1. A pessoa cria a conta, entra com e-mail e senha ou recupera a senha.
2. Depois de entrar, cria a família ou vê a família da qual já participa.
3. O administrador convida pelo e-mail de uma conta existente e ajusta a cidade. O membro vê a família e não vê o convite.

## Montar a lista

1. Busca produtos no catálogo e abre o detalhe, com marca, categoria e equivalências. O cadastro escolhe o tipo da relação.
2. Cria uma lista, adiciona produtos, define quantidade, marca preferida e alternativas aceitáveis. A quantidade pode ser informada em kg, g, l, ml ou un, e a tela grava na unidade base.
3. A lista da família fica visível para os membros. O membro autorizado vê e edita a mesma lista. O custo-alvo aparece como referência do catálogo.

## Pesquisar e comparar

1. O usuário pede a pesquisa manualmente. Escolhe a lista, os supermercados, as filiais disponíveis, a preferência de marca e as alternativas equivalentes.
2. Acompanha o progresso. Cada supermercado coleta de forma independente, no worker local durante a validação do MVP.
3. Vê o resultado por produto (preço da embalagem, preço por unidade, condições, confiança, evidência e data) e por supermercado (total estimado, encontrados, não encontrados, equivalentes e economia).
4. Pode receber uma sugestão de distribuição da lista entre lojas, considerando custo, quantidade de lojas, disponibilidade, equivalência, validade e confiança.

## Consultar o histórico

Consulta períodos de 7, 30, 60 e 90 dias. Cada preço mostra a data da coleta e se ainda é atual. Preço antigo não aparece como preço de hoje.

## Administrar integrações

O administrador do sistema cadastra rede, filial e fontes na tela local. A fonte nasce em `PENDING_VALIDATION`. Cadastrar a URL não ativa o coletor. Ele pode avançar o estado à mão, sem `ACTIVE`. O assistente completo percorre `PENDING_VALIDATION` → `DISCOVERING` → `COLLECTOR_REQUIRED` → `TESTING` → `ACTIVE`, com `INACTIVE` e `ERROR` à parte. Ele mostra páginas públicas, possíveis APIs, catálogos, encartes e a evidência de localização, pede teste e só ativa com aprovação administrativa. Coletor, teste e ativação ainda não estão nesta tela.
