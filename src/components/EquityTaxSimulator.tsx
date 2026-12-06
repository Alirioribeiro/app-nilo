import { useState } from 'react';
import { estimateMonthlyEquityTax, RECEITA_EQUITY_TAX_URL } from '../utils/monthlyEquityTax';
import { formatBRL } from '../utils/finance';

export function EquityTaxSimulator({ hide }: { hide: boolean }) {
  const [result, setResult] = useState<ReturnType<typeof estimateMonthlyEquityTax>>(null);
  const [invalid, setInvalid] = useState(false);
  return (
    <section className="space-y-3" aria-label="Simulação mensal de IR">
      <h3 className="font-bold">IR mensal de ações à vista</h3>
      <p className="text-xs text-texto-secundario">
        Simulação de operações comuns de pessoa física no Brasil. Consolide as vendas em todas as corretoras no mês e informe o resultado líquido já descontadas as despesas. Use apenas prejuízos e IRRF elegíveis ainda disponíveis.
      </p>
      <p className="text-xs text-texto-secundario">
        O cenário cobre ações à vista. Day trade, FIIs, ETFs, BDRs, outros ativos, cálculo do DARF e o imposto mínimo são tratados fora deste simulador.
      </p>
      <form className="grid gap-3 sm:grid-cols-2" onChange={() => { setResult(null); setInvalid(false); }} onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const estimates = estimateMonthlyEquityTax({
          saleTotal: Number(form.get('sales')),
          netResult: Number(form.get('result')),
          previousLoss: Number(form.get('loss')),
          availableWithholding: Number(form.get('withholding')),
        });
        setResult(estimates);
        setInvalid(!estimates);
      }}>
        <label>Vendas brutas no mês (R$)<input className="nilo-input w-full" name="sales" type="number" required step=".01" min="0" /></label>
        <label>Lucro ou prejuízo líquido (R$)<input className="nilo-input w-full" name="result" type="number" required step=".01" /></label>
        <label>Prejuízo anterior compensável (R$)<input className="nilo-input w-full" name="loss" type="number" required step=".01" min="0" /></label>
        <label>IRRF disponível (R$)<input className="nilo-input w-full" name="withholding" type="number" required step=".01" min="0" /></label>
        <label className="flex items-start gap-2 sm:col-span-2"><input type="checkbox" required /> Consolidei o mês e este cenário contém apenas operações comuns com ações à vista.</label>
        <p id="equity-tax-estimate-notice" className="rounded-lg border border-divisor bg-superficie-suave p-3 text-sm text-texto sm:col-span-2">
          <strong>Simulação manual.</strong> O Nilo estima o IR com os valores que você informa e não apura o imposto da sua carteira automaticamente.
        </p>
        <button aria-describedby="equity-tax-estimate-notice" className="nilo-botao min-h-[44px] px-3" type="submit">Estimar IR</button>
      </form>
      {invalid && <p role="alert" className="text-negativo">Revise os totais de vendas, resultado, prejuízo e IRRF.</p>}
      {result && <div role="status" className="space-y-1 text-sm">
        <p className="font-bold">IR estimado {formatBRL(result.estimatedTax, hide)}</p>
        {result.exemptGain && <p>Ganho isento neste cenário. As vendas no mês foram de até R$ 20.000.</p>}
        <p>Base tributável {formatBRL(result.taxableBase, hide)}</p>
        <p>Prejuízo compensado {formatBRL(result.compensatedLoss, hide)} · IRRF usado {formatBRL(result.usedWithholding, hide)}</p>
      </div>}
      <a className="text-sm underline" href={RECEITA_EQUITY_TAX_URL} target="_blank" rel="noreferrer">Regras de renda variável da Receita Federal</a>
    </section>
  );
}
