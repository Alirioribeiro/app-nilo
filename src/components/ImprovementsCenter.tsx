import { useState } from 'react';

const CATEGORIES = ['Experiência', 'Finanças', 'Investimentos', 'Dados'] as const;

interface Improvement {
  title: string;
  category: (typeof CATEGORIES)[number];
  priority: 'Alta' | 'Média';
  description: string;
  validateLater?: boolean;
}

const APPLIED = 'Aplicada';
const APPLIED_DATE = '2026-12-06';

const IMPROVEMENTS: Improvement[] = [
  {
    title: 'Performance do PWA: carregamento mais rápido no celular',
    category: 'Experiência',
    priority: 'Alta',
    description: 'Medir LCP, tempo total e bytes na primeira visita em 4G e na reabertura com cache.',
    validateLater: true,
  },
  {
    title: 'Metas financeiras com progresso e aporte direcionado',
    category: 'Finanças',
    priority: 'Alta',
    description: 'Cofres e Metas vincula aportes, preserva o histórico e recalcula o valor mensal. Para uma meta de R$ 10.000, um aporte de R$ 2.000 reduz a sugestão de R$ 1.000 para R$ 800 por mês, com dez meses restantes.',
  },
  {
    title: 'Preço médio, operações e cálculo de IR mensal',
    category: 'Investimentos',
    priority: 'Alta',
    description: 'O preço médio e as operações usam a base da carteira. O IR mensal é uma simulação manual para operações comuns com ações à vista.',
    validateLater: true,
  },
  {
    title: 'Contas fixas com lembrete de vencimento e baixa de pago',
    category: 'Finanças',
    priority: 'Média',
    description: 'Acompanhe vencimentos no app e registre ou desfaça pagamentos.',
  },
  {
    title: 'Limite por categoria com alerta aos 80% e resumo semanal',
    category: 'Finanças',
    priority: 'Média',
    description: 'Veja os gastos pagos e previstos, os avisos de limite e o resumo da semana.',
  },
  {
    title: 'Evolução patrimonial com rentabilidade comparada ao CDI e Ibovespa',
    category: 'Investimentos',
    priority: 'Média',
    description: 'Acompanhe o histórico e compare a rentabilidade com os índices quando houver dados para o período.',
  },
  {
    title: 'Modo offline confiável com fila de sincronização e indicador de status',
    category: 'Dados',
    priority: 'Média',
    description: 'Preserve as edições no aparelho e acompanhe as pendências na reconexão.',
  },
  {
    title: 'Rebalanceamento da carteira por alocação-alvo',
    category: 'Investimentos',
    priority: 'Média',
    description: 'Compare a alocação atual com as metas e simule o próximo aporte.',
  },
  {
    title: 'Alertas de preço e variação dos ativos',
    category: 'Investimentos',
    priority: 'Média',
    description: 'Confira alertas de preço-alvo e variação ao atualizar as cotações com o app aberto.',
  },
  {
    title: 'Exportação, backup e restauração dos dados',
    category: 'Dados',
    priority: 'Média',
    description: 'Exporte um backup JSON ou um CSV de transações e confira a prévia antes de restaurar.',
  },
];

export function ImprovementsCenter() {
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const visible = IMPROVEMENTS.filter((item) =>
    (!category || item.category === category) && (!status || status === APPLIED)
  );
  const sections = [
    { heading: 'Melhorias priorizadas', items: visible.filter(({ priority }) => priority === 'Alta') },
    { heading: 'Backlog aplicado', items: visible.filter(({ priority }) => priority === 'Média') },
  ];

  return (
    <div className="w-full max-w-[960px] mx-auto space-y-5">
      <div className="grid gap-3 sm:grid-cols-2" aria-label="Filtrar melhorias" role="group">
        <label className="grid gap-1 text-sm font-semibold text-texto">
          Categoria
          <select className="nilo-input min-h-[44px] w-full" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Todas as categorias</option>
            {CATEGORIES.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold text-texto">
          Status
          <select className="nilo-input min-h-[44px] w-full" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos os status</option>
            <option value={APPLIED}>{APPLIED}</option>
          </select>
        </label>
      </div>
      <p role="status" className="sr-only">{visible.length} melhorias exibidas</p>
      {sections.filter(({ items }) => items.length > 0).map(({ heading, items }) => (
        <section key={heading} className="space-y-3">
          <h2 className="font-display text-base font-bold text-petroleo">{heading}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item.title} className="nilo-cartao space-y-2 p-4">
                <h3 className="font-display text-sm font-bold text-texto">{item.title}</h3>
                <p className="text-sm text-texto-secundario">{item.description}</p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-texto">
                  <span>{item.category}</span>
                  <span className="rounded-full bg-superficie-suave px-2 py-1 text-petroleo">{APPLIED}</span>
                  <span>Prioridade {item.priority}</span>
                  <time dateTime={APPLIED_DATE}>06/12/2026</time>
                  {item.validateLater && (
                    <span className="rounded-full border border-dourado px-2 py-1 text-dourado-texto">Validar depois</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
