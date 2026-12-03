# Nilo — critérios de aceite de rentabilidade V1

Documento de preparação, não certificação de funcionalidade implementada.

## Separação de indicadores
- Valorização em aberto: valor de mercado menos custo remanescente.
- Resultado acumulado em reais: valorização + resultado realizado + proventos registrados, sem dupla contagem.
- TWR: encadeamento geométrico dos retornos entre fluxos externos. Exige avaliações da carteira nas fronteiras dos fluxos e tratamento explícito do horário.
- XIRR: taxa anual efetiva dos fluxos datados, incluindo valor terminal, com convenção ACT/365. Aportes negativos, retiradas positivas. Compra/venda interna não é fluxo externo se caixa faz parte da carteira. Dividendos internos não são retirada; reinvestimento não é novo aporte.

## Casos determinísticos
1. TWR sem fluxo: 1000 para 1100 = 10%.
2. Aporte de 500 após valorização de 1000 para 1100; carteira 1600 após aporte, final 1760: TWR = (1.1 × 1.1) − 1 = 21%.
3. XIRR: −1000 em 2025-01-01; +1100 em 2026-01-01: 10% a.a.
4. XIRR: −1000 em 2025-01-01; +900 em 2026-01-01: −10% a.a.
5. Aporte sem ganho: 1000, aporte de 500, terminal 1500, TWR e XIRR = 0 quando datas e avaliações forem suficientes.
6. Falta de sinal positivo/negativo, data inválida, valor terminal ausente, cotação estimada, fluxo sem avaliação de fronteira ou raiz não identificável: indicar indisponibilidade, não zero.
7. Fluxos com múltiplas mudanças de sinal: verificar ambiguidade de raízes; não retornar taxa arbitrária.
8. Benchmark somente no mesmo período, moeda e metodologia; ausência de dados não equivale a zero.

## Requisitos de dados
Auditar o histórico existente de operações, proventos, caixa, snapshots e eventos externos antes de calcular; snapshots mensais não bastam para TWR exato com aportes intramês. Não inferir aportes externos a partir de compras sem distinguir caixa. Preservar dados e explicitar cobertura temporal, fonte e data. Testar resultado negativo, liquidação integral e conta sem operações.

## Gate
Testes unitários analíticos, teste de integração, compilação, revisão de interface e homologação na branch de estabilização antes de declarar aprovado. Sem alteração em produção.
