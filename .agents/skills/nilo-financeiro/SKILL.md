---
name: nilo-financeiro
description: Revise, depure e altere os cálculos do Nilo, incluindo fluxo mensal, holerite, carteira, aportes, reserva, proventos e simuladores.
---

## Onde investigar

- Comece em `src/utils/finance.ts` e siga a função até quem a chama. Consulte `src/components/FinancasView.tsx`, `src/components/InvestirView.tsx`, `src/components/HomeDashboard.tsx` e `src/components/CalculatorsPanel.tsx` conforme o fluxo.
- Ao alterar a estrutura dos dados, confira `src/utils/stateValidation.ts`, os backups existentes e a sincronização com a API.
- Se o valor aparece em mais de uma tela ou no assistente, confira se as telas usam a mesma definição e respeitam a preferência de ocultar valores.

## Regras a verificar

- Use centavos inteiros ao dividir um pagamento e preserve a soma das parcelas. Na comparação entre à vista e parcelado, compare os custos ao centavo e trate o empate explicitamente.
- No aporte, teste saldo exato e saldo um centavo abaixo. A quantidade deve caber no orçamento e incluir todas as unidades que podem ser compradas.
- Na carteira, preserve o preço médio ponderado e os custos operacionais. Valide vendas na data da operação, inclusive vendas retroativas, parciais e de toda a posição. Separe resultado realizado, rentabilidade das posições abertas e proventos.
- No fluxo mensal, aplique o holerite à competência selecionada. Verifique valores previstos e realizados separadamente e trate bases zeradas ou taxas inválidas.
- Nos simuladores, explicite a unidade das taxas (mês ou ano) e valide os limites de prazo, saldo e contribuição usados no cálculo.

## Validação

1. Reproduza divergências com valores pequenos e calcule manualmente o resultado esperado.
2. Use `scripts/audit-finance.ts`, `scripts/unit-tests-finance.ts` e `scripts/regression.ts` como referência. Cubra uma regressão descoberta no teste mais próximo do cálculo.
3. Rode `npm run lint` e `npm test`. Se alterar a interface, rode `npm run build` e confira o fluxo no navegador.
