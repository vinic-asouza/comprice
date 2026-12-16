# Coleta e comparação

## Quem coleta

Cada supermercado tem um coletor independente. A falha de um não cancela os outros. Na validação do MVP, a coleta roda no worker local. A tela não espera o Playwright.

Prioridade das fontes:

1. API pública e estruturada, quando for acessível e apropriada.
2. Dado público do próprio site.
3. Navegação com Playwright.
4. Encarte e PDF públicos, como complemento.

Cadastrar uma URL não torna o coletor funcional. A API de cada rede é investigada à parte.

## O que a coleta registra

URL de origem, data e hora, método, supermercado, filial, identificador da pesquisa, identificador da execução, evidência de localização, evidência de modalidade, dados originais, resultado normalizado, resultado da validação e motivo de falha quando houver.

## O que entra no ranking

| Classificação | Efeito |
| --- | --- |
| `STORE_CONFIRMED` | Entra no ranking principal |
| `REGION_CONFIRMED` | Seção separada |
| `UNVERIFIED` | Fora do ranking principal |

Preço de e-commerce ou delivery não ocupa o lugar do presencial.

## Comparação

Por produto: nome, marca, supermercado, filial, preço da embalagem, preço por unidade, condições, quantidade mínima, tipo e validade da promoção, modalidade, confiança, evidência e data.

Por supermercado: total estimado, encontrados, não encontrados, equivalentes, economia, restrições e observações.

A melhor combinação pode distribuir a lista entre lojas. Considera menor custo, quantidade de lojas, disponibilidade, equivalência, validade e confiança.

## Histórico

Períodos de consulta: 7, 30, 60 e 90 dias. A origem e as condições de cada preço permanecem. Resultado de pesquisa e histórico são registros separados.
