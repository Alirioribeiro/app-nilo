export const RECEITA_EQUITY_TAX_URL = 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/renda-variavel/bolsa-de-valores-1';

interface EquityTaxInputs {
  saleTotal: number;
  netResult: number;
  previousLoss: number;
  availableWithholding: number;
}

/** Simulação isolada de operações comuns com ações à vista. Valores já consolidados pelo usuário. */
export function estimateMonthlyEquityTax(input: EquityTaxInputs) {
  const amounts = [input.saleTotal, input.netResult, input.previousLoss, input.availableWithholding];
  if (!amounts.every((value) => Number.isFinite(value) && Math.abs(value) <= 999_999_999_999) ||
      input.saleTotal < 0 || input.netResult > input.saleTotal ||
      input.previousLoss < 0 || input.availableWithholding < 0 ||
      (input.saleTotal === 0 && input.netResult !== 0)) return null;

  const [saleCents, gainCents, lossCents, withholdingCents] = amounts.map((value) =>
    Math.sign(value) * Math.round(Math.abs(value) * 100));
  const exemptGain = saleCents <= 2_000_000 && gainCents > 0;
  const compensation = exemptGain ? 0 : Math.min(Math.max(0, gainCents), lossCents);
  const base = exemptGain ? 0 : Math.max(0, gainCents - compensation);
  const grossTax = Math.round(base * 15 / 100);
  const usedWithholding = Math.min(grossTax, withholdingCents);
  return {
    exemptGain,
    compensatedLoss: compensation / 100,
    taxableBase: base / 100,
    usedWithholding: usedWithholding / 100,
    estimatedTax: (grossTax - usedWithholding) / 100,
  };
}
