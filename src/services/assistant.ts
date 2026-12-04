import { NiloAppState } from '../types/nilo';
import {
  computeMonthlyCashflow,
  computePortfolioSummary,
  formatBRL,
  formatNumber,
  formatPercent,
  formatCompactUserName,
  scoreAssetsForAporte,
} from '../utils/finance';

export interface AssistantResponse {
  title?: string;
  text: string;
  disclaimer: string;
  suggestedChips?: string[];
}

export interface AssistantEngine {
  processMessage(userMessage: string, state: NiloAppState): Promise<AssistantResponse> | AssistantResponse;
}

const DISCLAIMER_FIXO =
  'Simulação educativa e controle financeiro pessoal. O Nilo não é recomendação de compra ou venda e não faz indicação de ativos.';

export const DEFAULT_ASSISTANT_CHIPS = [
  'Quanto gastei este mês?',
  'Como está minha meta?',
  'Resumo da minha carteira',
  'Quanto recebi de proventos?',
  'Como funciona o Preço Teto Bazin?',
  'Minha carteira está concentrada?',
];

/**
 * Motor local determinístico por intenções com linguagem natural, curta e simpática.
 * Não requer conexão com internet nem chaves de API externas.
 */
export const localRuleBasedEngine = {
  processMessage(userMessage: string, state: NiloAppState): AssistantResponse {
    const q = userMessage.toLowerCase().trim();
    const currentMonth = new Date().toISOString().slice(0, 7);
    const firstName = formatCompactUserName(state.profile.name);

    const cashflow = computeMonthlyCashflow(state, currentMonth);
    const portfolio = computePortfolioSummary(
      state.assets,
      state.portfolioTransactions,
      state.dividends
    );

    // 1. Gastos, despesas e orçamento do mês
    if (
      q.includes('gasto') ||
      q.includes('gastei') ||
      q.includes('despesa') ||
      q.includes('orçamento') ||
      q.includes('orcamento') ||
      q.includes('sobrou') ||
      q.includes('sobra') ||
      q.includes('salário') ||
      q.includes('salario')
    ) {
      const expenses = cashflow.expensesPlanned;
      const income = cashflow.totalIncomePlanned;
      const balance = cashflow.projectedBalance;
      const commitment = cashflow.salaryCommitmentPct;

      let extraTip = '';
      if (balance > 0) {
        extraTip = ` Você ainda tem uma sobra projetada de ${formatBRL(balance)} para poupar ou direcionar a aportes!`;
      } else if (balance < 0) {
        extraTip = ` Atenção: as despesas superam as entradas em ${formatBRL(Math.abs(balance))}. Vale rever saídas não essenciais.`;
      }

      const commitmentText =
        commitment !== null
          ? `O seu comprometimento de renda está em ${formatNumber(commitment, 1)}%.`
          : 'Não há base salarial registrada na competência atual.';

      return {
        title: `Gastos de ${firstName} em ${currentMonth}`,
        text: `Neste mês, você já registrou um total de ${formatBRL(expenses)} em despesas para uma receita de ${formatBRL(income)}. ${commitmentText}${extraTip}`,
        disclaimer: DISCLAIMER_FIXO,
        suggestedChips: [
          'Como está minha meta?',
          'Resumo da minha carteira',
          'Minha carteira está concentrada?',
        ],
      };
    }

    // 2. Metas e Reserva de Emergência
    if (
      q.includes('meta') ||
      q.includes('reserva') ||
      q.includes('emergência') ||
      q.includes('emergencia') ||
      q.includes('objetivo') ||
      q.includes('quanto falta')
    ) {
      const emergencyGoal = state.goals.find((g) => g.isEmergencyReserve);
      const selectedGoal = emergencyGoal ?? state.goals[0];

      if (selectedGoal) {
        const current = selectedGoal.currentAmount;
        const target = selectedGoal.targetAmount;
        const pct = target > 0 ? (current / target) * 100 : 0;
        const diff = Math.max(0, target - current);

        const statusMsg =
          diff === 0
            ? 'Parabéns, você completou 100% dessa meta!'
            : `Faltam ${formatBRL(diff)} para você atingir o alvo de ${formatBRL(target)}.`;

        return {
          title: `Meta: ${selectedGoal.name}`,
          text: `Sua principal meta cadastrada (${selectedGoal.name}) está em ${formatBRL(current)} (${formatNumber(pct, 1)}% do objetivo). ${statusMsg} Sua reserva cobre cerca de ${formatNumber(cashflow.emergencyMonths, 1)} meses das suas despesas essenciais.`,
          disclaimer: DISCLAIMER_FIXO,
          suggestedChips: [
            'Quanto gastei este mês?',
            'Resumo da minha carteira',
            'Quanto recebi de proventos?',
          ],
        };
      }

      return {
        title: 'Suas Metas Financeiras',
        text: `Sua reserva de emergência atual cobre cerca de ${formatNumber(cashflow.emergencyMonths, 1)} meses de gastos essenciais. Você pode cadastrar metas específicas na aba Finanças → Metas para acompanhar o progresso!`,
        disclaimer: DISCLAIMER_FIXO,
        suggestedChips: ['Quanto gastei este mês?', 'Resumo da minha carteira'],
      };
    }

    // 3. Proventos e Dividendos
    if (
      q.includes('dividendo') ||
      q.includes('provento') ||
      q.includes('renda passiva') ||
      q.includes('renda mensal') ||
      q.includes('pingou')
    ) {
      const monthDivs = portfolio.dividendsCurrentMonth;
      const totalDivs = portfolio.totalDividends;

      return {
        title: 'Seus Proventos Registrados',
        text: `Neste mês corrente (${currentMonth}), você registrou ${formatBRL(monthDivs)} em proventos (dividendos e JCP). No acumulado histórico de toda a sua carteira, o total já soma ${formatBRL(totalDivs)}. Cada provento reinvestido acelera o efeito dos juros compostos!`,
        disclaimer: DISCLAIMER_FIXO,
        suggestedChips: [
          'Resumo da minha carteira',
          'Como funciona o Preço Teto Bazin?',
          'Quanto gastei este mês?',
        ],
      };
    }

    // 4. Carteira, Patrimônio e Investimentos
    if (
      q.includes('carteira') ||
      q.includes('patrimônio') ||
      q.includes('patrimonio') ||
      q.includes('investimento') ||
      q.includes('rentabilidade') ||
      q.includes('ações') ||
      q.includes('acoes') ||
      q.includes('fiis') ||
      q.includes('fii')
    ) {
      const total = portfolio.totalMarketValue;
      const retPct = portfolio.totalReturnPct;
      const count = portfolio.positions.length;
      const maxPos = portfolio.positions[0];

      let posDetail = '';
      if (maxPos) {
        posDetail = ` Sua maior posição é em ${maxPos.ticker}, que representa ${formatNumber(maxPos.allocationPct, 1)}% do total.`;
      }

      return {
        title: 'Visão Geral da Sua Carteira',
        text: `Você possui ${count} ativo(s) com patrimônio avaliado em ${formatBRL(total)}, com rentabilidade das posições abertas de ${formatPercent(retPct, true)} sobre o custo aportado.${posDetail}`,
        disclaimer: DISCLAIMER_FIXO,
        suggestedChips: [
          'Minha carteira está concentrada?',
          'Quanto recebi de proventos?',
          'Como funciona o Preço Teto Bazin?',
        ],
      };
    }

    // 5. Riscos e Concentração
    if (
      q.includes('risco') ||
      q.includes('concentra') ||
      q.includes('diversifica') ||
      q.includes('perigo')
    ) {
      const concentrated = portfolio.positions.filter((p) => p.allocationPct > 20);

      if (concentrated.length > 0) {
        const names = concentrated
          .map((c) => `${c.ticker} (${formatNumber(c.allocationPct, 1)}%)`)
          .join(', ');
        return {
          title: 'Atenção à Concentração',
          text: `Você tem ativos que ultrapassam 20% do total da sua carteira: ${names}. Na gestão de risco, evitar que um único ativo domine o portfólio protege contra oscilações bruscas de uma única empresa ou fundo.`,
          disclaimer: DISCLAIMER_FIXO,
          suggestedChips: [
            'Resumo da minha carteira',
            'Quanto gastei este mês?',
            'Como funciona o Preço Teto Bazin?',
          ],
        };
      }

      return {
        title: 'Equilíbrio e Risco',
        text: 'Ótima notícia! Nenhuma das suas posições individuais excede 20% da carteira no momento. Manter ativos descorrelacionados em ações, FIIs e caixa de emergência é a base de uma estratégia sustentável.',
        disclaimer: DISCLAIMER_FIXO,
        suggestedChips: [
          'Resumo da minha carteira',
          'Como está minha meta?',
          'Como funciona o Preço Teto Bazin?',
        ],
      };
    }

    // 6. Dúvidas sobre Graham e Bazin
    if (
      q.includes('bazin') ||
      q.includes('teto') ||
      q.includes('graham') ||
      q.includes('justo') ||
      q.includes('valuation') ||
      q.includes('pvp') ||
      q.includes('p/vp')
    ) {
      return {
        title: 'Métodos Didáticos de Valuation',
        text: '• Preço-Teto (Bazin): Divide o dividendo anual sustentável pela taxa desejada (ex: R$ 1,20 ÷ 6% = R$ 20,00).\n• Preço Justo (Graham): √(22,5 × LPA × VPA), focado em empresas não financeiras com lucro e patrimônio positivos.\nEsses modelos servem como balizadores de disciplina de preço, e não como recomendação.',
        disclaimer: DISCLAIMER_FIXO,
        suggestedChips: [
          'Resumo da minha carteira',
          'Quanto recebi de proventos?',
          'Quanto gastei este mês?',
        ],
      };
    }

    // 7. Saudação ou Ajuda Genérica
    return {
      title: `Olá, ${firstName}! Sou o Nilo`,
      text: `Estou aqui para ajudar você a entender seus números! Posso te responder sobre seus gastos deste mês (${formatBRL(cashflow.expensesPlanned)}), o progresso das suas metas, a rentabilidade da sua carteira ou explicar indicadores financeiros de forma simples.`,
      disclaimer: DISCLAIMER_FIXO,
      suggestedChips: [
        'Quanto gastei este mês?',
        'Como está minha meta?',
        'Resumo da minha carteira',
        'Quanto recebi de proventos?',
      ],
    };
  },
};

/**
 * Ponto de entrada central para o assistente.
 * Se uma IA externa for configurada no futuro (via proxy de backend /api/assistant),
 * ela pode ser plugada aqui sem expor chave no cliente.
 */
export async function askNiloAssistant(
  query: string,
  state: NiloAppState
): Promise<AssistantResponse> {
  // Motor local por padrão (100% offline-first, seguro e sem expor dados)
  return localRuleBasedEngine.processMessage(query, state);
}
