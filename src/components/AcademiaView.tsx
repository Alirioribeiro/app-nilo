import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronRight,
  Coins,
  Compass,
  Flag,
  Heart,
  Layers,
  Lock,
  MessageSquare,
  PieChart,
  Play,
  School,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  UserMinus,
  Users,
} from 'lucide-react';
import { FEATURES } from '../config/features';
import { ACADEMY_MODULES, EDUCATIONAL_CHALLENGES } from '../data/initialState';
import { AcademyLesson, MainTab, NiloAppState } from '../types/nilo';
import {
  computePortfolioSummary,
  formatNumber,
  getLevelInfo,
} from '../utils/finance';
import { AllocationDonut } from './Charts';
import { Avatar3DViewer } from './Avatar3DViewer';
import { AvatarPortrait } from './AvatarPortrait';
import { useOnlineStatus } from './PWAInstallButton';
import { CLOUD_ENABLED } from '../services/cloud';
import { useToast } from './ui/Toast';

export type AcademiaSubTab = 'feed' | 'carteiras' | 'jornada' | 'academia';

const GROUPS = [
  'Todos',
  'Dividendos',
  'Fundos imobiliários',
  'Investimento em valor',
  'Renda fixa',
  'Iniciantes',
  'Independência financeira',
  'Investimentos internacionais',
];

const FORBIDDEN_PATTERNS = [
  /garantid[oa]/i,
  /compre meu curso/i,
  /lucro certo/i,
  /pix/i,
  /whatsapp/i,
  /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/,
];

type TabIcon = React.ComponentType<{ size?: number; className?: string }>;

const SEGMENTED_TABS: { id: AcademiaSubTab; label: string; Icon: TabIcon }[] = [
  ...(FEATURES.community
    ? ([
        { id: 'feed', label: 'Comunidade', Icon: Users },
        { id: 'carteiras', label: 'Carteiras %', Icon: PieChart },
      ] as { id: AcademiaSubTab; label: string; Icon: TabIcon }[])
    : []),
  ...(FEATURES.xpGamification
    ? ([{ id: 'jornada', label: 'Jornada', Icon: Trophy }] as {
        id: AcademiaSubTab;
        label: string;
        Icon: TabIcon;
      }[])
    : []),
  { id: 'academia', label: 'Academia', Icon: School },
];

interface AcademiaViewProps {
  state: NiloAppState;
  subTab: AcademiaSubTab;
  onChangeSubTab: (t: AcademiaSubTab) => void;
  onAddPost: (content: string, group: string, includeAllocation: boolean) => void;
  onToggleLikePost: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onReportPost: (postId: string) => void;
  onBlockAuthor: (authorName: string) => void;
  onCompleteLessonQuiz: (lesson: AcademyLesson) => void;
  onToggleFavoriteLesson?: (lessonId: string) => void;
  onCompleteChallenge: (challengeId: string, xp: number, coins: number, title: string) => void;
  onNavigateTab: (tab: MainTab, subview?: string) => void;
  onOpenAssistant?: () => void;
  isAuthenticated?: boolean;
}

const GLOSSARY_TERMS: { term: string; category: string; summary: string }[] = [
  {
    term: 'P/L (Preço sobre Lucro)',
    category: 'Valuation',
    summary:
      'Indica quantos anos de lucro atual seriam necessários para pagar o preço da ação, mantendo o lucro constante.',
  },
  {
    term: 'P/VP (Preço sobre Valor Patrimonial)',
    category: 'Valuation',
    summary:
      'Compara o preço de mercado ao patrimônio líquido por ação ou cota. Abaixo de 1 pode sugerir desconto, exigindo análise de qualidade.',
  },
  {
    term: 'Dividend Yield (DY)',
    category: 'Proventos',
    summary:
      'Relação percentual entre os dividendos pagos nos últimos 12 meses e a cotação atual do ativo.',
  },
  {
    term: 'Yield on Cost (YoC)',
    category: 'Proventos',
    summary:
      'Retorno anual em proventos calculado sobre o seu preço médio histórico de aquisição, e não sobre a cotação de hoje.',
  },
  {
    term: 'ROE e ROIC',
    category: 'Qualidade',
    summary:
      'ROE mede retorno sobre o patrimônio líquido; ROIC mede retorno sobre todo o capital investido (próprio + dívidas).',
  },
  {
    term: 'Preço-Teto (Bazin)',
    category: 'Estratégia',
    summary:
      'Preço máximo de compra calculado como Dividendo Anual Sustentável dividido pelo retorno mínimo desejado (ex.: 6% ao ano).',
  },
  {
    term: 'Preço Justo (Graham)',
    category: 'Estratégia',
    summary:
      'Estimativa clássica dada por √(22,5 × LPA × VPA), aplicada apenas a empresas lucrativas fora do setor financeiro.',
  },
  {
    term: 'Margem de Segurança',
    category: 'Gestão de Risco',
    summary:
      'Diferença percentual entre o valor intrínseco estimado e o preço pago, protegendo contra imprevistos e erros de projeção.',
  },
  {
    term: 'Tesouro Selic / CDB 100% CDI',
    category: 'Reserva',
    summary:
      'Ativos pós-fixados de alta liquidez diária e baixa volatilidade, ideais para reserva de emergência.',
  },
  {
    term: 'IPCA+',
    category: 'Renda Fixa',
    summary:
      'Títulos híbridos que pagam a variação oficial da inflação (IPCA) somada a uma taxa real contratada.',
  },
];

export const AcademiaView: React.FC<AcademiaViewProps> = ({
  state,
  subTab,
  onChangeSubTab,
  onAddPost,
  onToggleLikePost,
  onAddComment,
  onReportPost,
  onBlockAuthor,
  onCompleteLessonQuiz,
  onToggleFavoriteLesson,
  onCompleteChallenge,
  onNavigateTab,
  onOpenAssistant,
  isAuthenticated = false,
}) => {
  const toast = useToast();
  const online = useOnlineStatus();
  const [groupFilter, setGroupFilter] = useState('Todos');
  const [postDraft, setPostDraft] = useState('');
  const [postGroup, setPostGroup] = useState('Iniciantes');
  const [sharePctInPost, setSharePctInPost] = useState(false);
  const [safetyWarning, setSafetyWarning] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [activeLesson, setActiveLesson] = useState<AcademyLesson | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string>('');
  const [quizReviewed, setQuizReviewed] = useState(false);
  const lessonId = activeLesson?.id;
  useEffect(() => {
    setQuizAnswers({});
    setQuizFeedback('');
    setQuizReviewed(false);
  }, [lessonId]);
  const [academiaToolView, setAcademiaToolView] = useState<'glossario' | 'estudos' | null>(null);
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [studiesFilter, setStudiesFilter] = useState<'favoritas' | 'concluidas'>('favoritas');

  const effectiveSubTab: AcademiaSubTab =
    (subTab === 'feed' || subTab === 'carteiras') && !FEATURES.community
      ? 'academia'
      : subTab === 'jornada' && !FEATURES.xpGamification
      ? 'academia'
      : subTab;

  const portfolio = useMemo(
    () =>
      computePortfolioSummary(
        state.assets,
        state.portfolioTransactions,
        state.dividends
      ),
    [state.assets, state.portfolioTransactions, state.dividends]
  );

  const levelInfo = getLevelInfo(state.gamification.xp);

  const visiblePosts = state.posts.filter((p) => {
    if (state.blockedAuthors.includes(p.authorName)) return false;
    if (p.reported) return false;
    if (groupFilter !== 'Todos' && p.group !== groupFilter) return false;
    return true;
  });

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = postDraft.trim();
    if (!txt) return;
    if (FORBIDDEN_PATTERNS.some((rx) => rx.test(txt))) {
      setSafetyWarning(
        'Publicação bloqueada pelas diretrizes de segurança: não são permitidas promessas de retorno garantido, venda de cursos, divulgação de contatos pessoais ou dados sensíveis.'
      );
      return;
    }
    setSafetyWarning('');
    onAddPost(txt, postGroup, sharePctInPost);
    setPostDraft('');
    setSharePctInPost(false);
  };

  const handleQuizSubmit = (lesson: AcademyLesson) => {
    if (!lesson.quiz.length || lesson.quiz.some(q => quizAnswers[q.id] === undefined)) {
      setQuizFeedback('Responda todas as perguntas antes de validar.');
      setQuizReviewed(false);
      return;
    }
    setQuizReviewed(true);
    const allCorrect = lesson.quiz.every(
      (q) => quizAnswers[q.id] === q.correctIndex
    );
    if (!allCorrect) {
      setQuizFeedback(
        'Algumas respostas ainda precisam de revisão. Leia o conteúdo e tente novamente.'
      );
      toast.error('Revise suas respostas.', 'Releia a aula e tente novamente.');
      return;
    }
    const alreadyDone = state.gamification.passedQuizzes.includes(lesson.id);
    onCompleteLessonQuiz(lesson);
    if (FEATURES.xpGamification) {
      setQuizFeedback(
        alreadyDone
          ? 'Revisão concluída! As recompensas desta aula já foram creditadas anteriormente.'
          : `Parabéns! Aula aprovada: +${lesson.xpReward} XP e +${lesson.coinReward} moedas creditadas.`
      );
    } else {
      setQuizFeedback(
        alreadyDone
          ? 'Revisão concluída! Esta aula já estava marcada como finalizada.'
          : 'Parabéns! Aula concluída com sucesso.'
      );
    }
    toast.success('Aula concluída.', lesson.title);
  };

  const favoriteLessonIds = state.gamification.favoriteLessons ?? [];

  const handleToggleFav = (lesson: AcademyLesson) => {
    if (!onToggleFavoriteLesson) return;
    const wasFav = favoriteLessonIds.includes(lesson.id);
    onToggleFavoriteLesson(lesson.id);
    if (wasFav) {
      toast.info('Aula removida dos favoritos.', lesson.title, {
        actionLabel: 'Desfazer',
        onAction: () => {
          onToggleFavoriteLesson(lesson.id);
          toast.success('Aula favoritada.', lesson.title);
        },
      });
    } else {
      toast.success('Aula adicionada aos favoritos.', lesson.title);
    }
  };

  const totalLessonsCount = ACADEMY_MODULES.reduce(
    (sum, m) => sum + m.lessons.length,
    0
  );
  const completedLessonsCount = state.gamification.completedLessons.length;
  const progressPct =
    totalLessonsCount > 0
      ? Math.round((completedLessonsCount / totalLessonsCount) * 100)
      : 0;
  const allLessons = ACADEMY_MODULES.flatMap((m) =>
    m.lessons.map((l) => ({ lesson: l, module: m }))
  );
  const nextPendingEntry =
    allLessons.find(
      ({ lesson }) => !state.gamification.completedLessons.includes(lesson.id)
    ) ?? allLessons[0];

  const openModuleOrLesson = (moduleIndex: number) => {
    const mod = ACADEMY_MODULES[moduleIndex] ?? ACADEMY_MODULES[0];
    if (mod?.lessons[0]) {
      setActiveLesson(mod.lessons[0]);
      setQuizFeedback('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById('academia-trilhas')?.scrollIntoView({ behavior: 'smooth' });
  };

  const academiaGrid: {
    label: string;
    Icon: TabIcon;
    accentGold?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'Essencial',
      Icon: BookOpen,
      onClick: () => openModuleOrLesson(0),
    },
    {
      label: 'Investidor',
      Icon: TrendingUp,
      accentGold: true,
      onClick: () => openModuleOrLesson(1),
    },
    {
      label: 'Fundamentos',
      Icon: Layers,
      accentGold: true,
      onClick: () => openModuleOrLesson(2),
    },
    {
      label: 'Valuation',
      Icon: Search,
      onClick: () => onNavigateTab('investir', 'rankings'),
    },
    {
      label: 'Métodos Nilo',
      Icon: Sparkles,
      accentGold: true,
      onClick: () => onNavigateTab('investir', 'motor'),
    },
    {
      label: 'Estratégias',
      Icon: Compass,
      onClick: () => onNavigateTab('investir', 'estrategias'),
    },
    {
      label: 'Setores',
      Icon: Building2,
      onClick: () => onNavigateTab('investir', 'buscar'),
    },
    {
      label: 'Glossário',
      Icon: Award,
      onClick: () => {
        setActiveLesson(null);
        setAcademiaToolView('glossario');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
    {
      label: 'Meus estudos',
      Icon: Bookmark,
      accentGold: true,
      onClick: () => {
        setActiveLesson(null);
        setAcademiaToolView('estudos');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    },
  ];

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q)
    );
  }, [glossaryQuery]);

  const studyLessons = useMemo(() => {
    const list =
      studiesFilter === 'favoritas'
        ? allLessons.filter(({ lesson }) => favoriteLessonIds.includes(lesson.id))
        : allLessons.filter(({ lesson }) =>
            state.gamification.completedLessons.includes(lesson.id)
          );
    return list;
  }, [allLessons, favoriteLessonIds, state.gamification.completedLessons, studiesFilter]);

  return (
    <div className="w-full max-w-[1120px] mx-auto space-y-4">
      {!activeLesson && !academiaToolView && (
        <header className="space-y-1">
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-texto leading-tight">
            Academia
          </h1>
          <p className="text-[13px] text-texto-secundario">
            Aprenda fundamentos financeiros e acompanhe seu ritmo de estudos.
          </p>
        </header>
      )}

      {SEGMENTED_TABS.length > 1 && (
        <div
          role="tablist"
          aria-label="Seções da Academia"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
        >
          {SEGMENTED_TABS.map(({ id, label, Icon }) => {
            const active = effectiveSubTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubTab(id)}
                className={`nilo-botao min-h-[44px] h-11 px-4 rounded-xl text-[13px] font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
                  active
                    ? 'bg-petroleo text-superficie'
                    : 'bg-superficie-suave text-texto hover:bg-divisor'
                }`}
              >
                <Icon size={20} className="shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {FEATURES.community && effectiveSubTab === 'feed' && (
        <div className="space-y-4">
          <form
            onSubmit={handlePublish}
            className="nilo-cartao p-4 space-y-3"
          >
            <div className="flex items-start gap-3">
              <AvatarPortrait mood="feliz" size={40} className="shrink-0 mt-0.5" />
              <textarea
                rows={2}
                value={postDraft}
                onChange={(e) => setPostDraft(e.target.value)}
                placeholder="No que você está pensando? Compartilhe uma análise educativa..."
                className="flex-1 p-3 rounded-[12px] bg-fundo border border-divisor text-[14px] text-texto placeholder:text-texto-secundario resize-none focus:outline-none focus:ring-2 focus:ring-acao"
              />
            </div>

            {safetyWarning && (
              <p className="text-[12px] font-semibold text-negativo">{safetyWarning}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-divisor">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Categoria da publicação"
                  value={postGroup}
                  onChange={(e) => setPostGroup(e.target.value)}
                  className="min-h-[44px] px-3.5 rounded-full bg-superficie-suave border border-divisor text-[12px] font-semibold text-texto focus:outline-none focus:ring-2 focus:ring-acao"
                >
                  {GROUPS.filter((g) => g !== 'Todos').map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setSharePctInPost((v) => !v)}
                  className={`nilo-botao min-h-[44px] px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
                    sharePctInPost
                      ? 'bg-petroleo text-superficie'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                  title="Anexar distribuição da carteira em %"
                >
                  <PieChart size={18} />
                  <span>{sharePctInPost ? 'Carteira % anexa' : 'Anexar %'}</span>
                </button>
              </div>

              <button
                type="submit"
                title={
                  CLOUD_ENABLED && isAuthenticated && online
                    ? 'Publicar na comunidade'
                    : 'Salvar publicação localmente no aparelho'
                }
                className="nilo-botao min-h-[44px] px-5 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
              >
                <Send size={16} />
                <span>Publicar</span>
              </button>
            </div>
          </form>

          <div
            aria-label="Filtrar por categoria"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
          >
            {GROUPS.map((g) => {
              const active = groupFilter === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`nilo-botao min-h-[44px] px-4 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${
                    active
                      ? 'bg-petroleo text-superficie'
                      : 'bg-superficie-suave text-texto hover:bg-divisor'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>

          {(!CLOUD_ENABLED || !online || !isAuthenticated) && (
            <div className="rounded-[16px] bg-superficie-suave border border-divisor px-4 py-3 flex items-center gap-2.5 text-[12px] text-texto">
              <ShieldCheck size={20} className="text-petroleo shrink-0" />
              <span>
                {!online
                  ? 'Sem conexão · Suas anotações ficam salvas localmente no aparelho.'
                  : !CLOUD_ENABLED
                  ? 'Modo Local · Comunidade online: Disponível em breve. Suas anotações ficam salvas no aparelho.'
                  : 'Modo Local · Ative seu perfil em Menu → Configurações.'}
              </span>
            </div>
          )}

          {visiblePosts.length === 0 ? (
            <div className="nilo-cartao p-6 flex flex-col items-center gap-2 text-center text-[13px] text-texto-secundario">
              <AvatarPortrait mood="analitico" size={44} alt="Nenhuma publicação" />
              <span>Nenhuma publicação encontrada nesta categoria.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {visiblePosts.map((post) => (
                <article
                  key={post.id}
                  className="nilo-cartao p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {post.isOfficial ? (
                        <AvatarPortrait mood="confiante" size={38} className="shrink-0" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-petroleo text-superficie font-bold text-[12px] flex items-center justify-center shrink-0">
                          {post.authorName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <strong className="text-[14px] font-bold text-texto truncate">
                            {post.authorName}
                          </strong>
                          {post.isOfficial && (
                            <CheckCircle2 size={16} className="text-acao shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-texto-secundario truncate">
                          {post.group} · {post.createdAt}
                        </p>
                      </div>
                    </div>

                    {!post.isOfficial && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onReportPost(post.id)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-texto-secundario hover:text-negativo hover:bg-fundo transition-colors"
                          title="Denunciar conteúdo"
                          aria-label="Denunciar publicação"
                        >
                          <Flag size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onBlockAuthor(post.authorName)}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-texto-secundario hover:text-negativo hover:bg-fundo transition-colors"
                          title="Bloquear autor"
                          aria-label="Bloquear autor"
                        >
                          <UserMinus size={18} />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="text-[14px] text-texto leading-relaxed">{post.content}</p>

                  {post.sharedAllocation && post.sharedAllocation.length > 0 && (
                    <div className="rounded-[12px] bg-fundo text-texto p-3.5 space-y-2.5 border border-divisor">
                      <p className="text-[11px] font-bold text-petroleo">
                        Distribuição compartilhada (somente %)
                      </p>
                      <div className="flex items-end gap-1.5 h-10">
                        {post.sharedAllocation.map((s) => (
                          <div
                            key={s.label}
                            className="flex-1 flex flex-col justify-end h-full"
                            title={`${s.label}: ${formatNumber(s.pct, 1)}%`}
                          >
                            <div
                              className="w-full rounded-t-md bg-petroleo"
                              style={{ height: `${Math.max(18, Math.min(100, s.pct))}%` }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[12px] nilo-numero">
                        {post.sharedAllocation.map((s) => (
                          <span key={s.label} className="text-texto-secundario">
                            {s.label}:{' '}
                            <strong className="text-petroleo">
                              {formatNumber(s.pct, 1)}%
                            </strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-1 text-[12px]">
                    <button
                      type="button"
                      onClick={() => onToggleLikePost(post.id)}
                      className={`nilo-botao flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-semibold transition-colors ${
                        post.likedByMe
                          ? 'bg-petroleo text-superficie'
                          : 'bg-superficie-suave text-texto hover:bg-divisor'
                      }`}
                    >
                      <Heart size={18} />
                      <span className="nilo-numero">{post.likes}</span>
                    </button>
                    <span className="flex items-center gap-1.5 text-texto-secundario nilo-numero">
                      <MessageSquare size={18} />
                      {post.comments.length} comentários
                    </span>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-divisor">
                      {post.comments.map((c) => (
                        <div
                          key={c.id}
                          className="text-[12px] bg-fundo rounded-xl px-3 py-2 border border-divisor/60"
                        >
                          <strong className="text-petroleo">{c.author}:</strong>{' '}
                          <span className="text-texto">{c.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const text = (commentDrafts[post.id] ?? '').trim();
                      if (!text) return;
                      if (FORBIDDEN_PATTERNS.some((rx) => rx.test(text))) {
                        setSafetyWarning(
                          'Comentário bloqueado pelas diretrizes de segurança: evite promessas garantidas, venda de cursos ou dados pessoais.'
                        );
                        return;
                      }
                      setSafetyWarning('');
                      onAddComment(post.id, text);
                      setCommentDrafts({ ...commentDrafts, [post.id]: '' });
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Adicionar comentário educativo..."
                      value={commentDrafts[post.id] ?? ''}
                      onChange={(e) =>
                        setCommentDrafts({ ...commentDrafts, [post.id]: e.target.value })
                      }
                      className="flex-1 min-h-[44px] px-3.5 rounded-full bg-fundo border border-divisor text-[12px] text-texto placeholder:text-texto-secundario focus:outline-none focus:ring-2 focus:ring-acao"
                    />
                    <button
                      type="submit"
                      className="nilo-botao min-h-[44px] px-4 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-[12px] font-semibold transition-colors"
                    >
                      Enviar
                    </button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {FEATURES.community && effectiveSubTab === 'carteiras' && (
        <div className="nilo-cartao p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-bold text-texto">
                Prévia de Carteira Compartilhável (Somente %)
              </h2>
              <p className="text-[12px] text-texto-secundario mt-0.5">
                Por privacidade e segurança (LGPD), valores em R$ permanecem privados. Apenas percentuais são incluídos ao publicar na Comunidade.
              </p>
            </div>
            <Lock size={20} className="text-petroleo shrink-0" />
          </div>

          <AllocationDonut
            items={portfolio.allocationByClass}
            centerLabel="%"
            hideValues={true}
          />

          <div className="pt-3 border-t border-divisor flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-texto-secundario nilo-numero">
              Ativos:{' '}
              {portfolio.positions
                .map((p) => `${p.ticker} (${formatNumber(p.allocationPct, 0)}%)`)
                .join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => {
                onAddPost(
                  `Compartilhei minha alocação atual em percentuais para troca de ideias sobre diversificação.`,
                  'Iniciantes',
                  true
                );
                onChangeSubTab('feed');
              }}
              className="nilo-botao w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-[13px] font-semibold transition-colors"
            >
              Compartilhar composição em % no feed
            </button>
          </div>
        </div>
      )}

      {FEATURES.xpGamification && effectiveSubTab === 'jornada' && (
        <div className="space-y-4">
          <div className="nilo-cartao p-4 sm:p-5 flex flex-col md:flex-row items-center gap-4 sm:gap-5">
            {FEATURES.extraAvatars && (
              <div className="w-full md:w-52 shrink-0 rounded-2xl bg-fundo border border-divisor overflow-hidden">
                <Avatar3DViewer
                  avatar={state.avatar}
                  celebrating={state.gamification.xp >= 1000}
                  heightClass="h-40 sm:h-44"
                  compact
                />
              </div>
            )}
            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-bold text-acao">Nível {levelInfo.level}</p>
                  <h2 className="text-[22px] font-bold text-texto">{levelInfo.title}</h2>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-superficie-suave border border-divisor px-3.5 py-2 nilo-numero">
                  <Coins size={18} className="text-dourado-texto" />
                  <span className="text-[12px] font-bold text-petroleo">
                    {state.gamification.coins} moedas
                  </span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[12px] nilo-numero mb-1 text-texto-secundario">
                  <span>{state.gamification.xp} XP acumulado</span>
                  <span>Meta nível seguinte: {levelInfo.nextLevelXp} XP</span>
                </div>
                <div className="h-2 rounded-full bg-fundo border border-divisor overflow-hidden">
                  <div
                    className="h-full rounded-full bg-petroleo"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {FEATURES.extraAvatars && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('menu', 'avatar')}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-[12px] font-semibold"
                  >
                    Personalizar Avatar
                  </button>
                )}
                {FEATURES.store && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('menu', 'loja')}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-superficie-suave text-texto text-[12px] font-semibold hover:bg-divisor"
                  >
                    Abrir Loja Nilo
                  </button>
                )}
                {FEATURES.assistantChat && onOpenAssistant && (
                  <button
                    type="button"
                    onClick={onOpenAssistant}
                    className="nilo-botao min-h-[44px] px-4 py-2 rounded-full bg-superficie-suave border border-divisor text-petroleo text-[12px] font-semibold flex items-center gap-1.5 hover:bg-divisor"
                  >
                    <Sparkles size={16} />
                    <span>Assistente Nilo</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="nilo-cartao p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Trophy size={20} className="text-dourado-texto" />
              <h3 className="text-[16px] font-bold text-texto">
                Missões e Desafios Educativos
              </h3>
            </div>
            <p className="text-[12px] text-texto-secundario">
              Recompensas valorizam educação, orçamento e reserva de emergência — nunca frequência de negociação ou valor investido.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {EDUCATIONAL_CHALLENGES.map((ch) => {
                const done = state.gamification.completedChallenges.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className="rounded-[16px] bg-fundo p-4 flex flex-col justify-between gap-3 border border-divisor"
                  >
                    <div>
                      <p className="text-[11px] font-bold text-acao">
                        {ch.category} · +{ch.xpReward} XP · +{ch.coinReward} moedas
                      </p>
                      <h4 className="text-[14px] font-bold text-texto mt-0.5">{ch.title}</h4>
                      <p className="text-[12px] text-texto-secundario mt-1">{ch.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={done}
                      onClick={() =>
                        onCompleteChallenge(ch.id, ch.xpReward, ch.coinReward, ch.title)
                      }
                      className={`nilo-botao min-h-[44px] px-4 py-1.5 rounded-full text-[12px] font-semibold flex items-center justify-center gap-1.5 ${
                        done
                          ? 'bg-superficie-suave text-positivo cursor-default'
                          : 'bg-petroleo hover:bg-petroleo-medio text-superficie'
                      }`}
                    >
                      <CheckCircle2 size={16} />
                      <span>{done ? 'Missão concluída' : 'Registrar conclusão'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {effectiveSubTab === 'academia' && (
        <div className="space-y-4">
          {academiaToolView === 'glossario' && !activeLesson && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAcademiaToolView(null)}
                  aria-label="Voltar para Academia"
                  className="nilo-botao w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie border border-divisor text-petroleo flex items-center justify-center hover:bg-superficie-suave shrink-0"
                >
                  <ArrowLeft size={20} />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[22px] font-bold text-texto leading-tight truncate">
                    Glossário Financeiro
                  </h2>
                  <p className="text-[12px] text-texto-secundario">
                    Termos essenciais da B3, valuation e renda fixa.
                  </p>
                </div>
              </div>

              <div className="nilo-cartao p-4">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-texto-secundario"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={glossaryQuery}
                    onChange={(e) => setGlossaryQuery(e.target.value)}
                    placeholder="Buscar termo (ex.: P/VP, Bazin, ROE, Selic)..."
                    className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-fundo border border-divisor text-sm text-texto placeholder:text-texto-secundario focus:outline-none focus:ring-2 focus:ring-acao"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredGlossary.map((item) => (
                  <div key={item.term} className="nilo-cartao p-4 space-y-1.5">
                    <p className="text-[11px] font-bold text-acao">{item.category}</p>
                    <h3 className="text-[15px] font-bold text-texto">{item.term}</h3>
                    <p className="text-[12px] text-texto-secundario leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {academiaToolView === 'estudos' && !activeLesson && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setAcademiaToolView(null)}
                    aria-label="Voltar para Academia"
                    className="nilo-botao w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie border border-divisor text-petroleo flex items-center justify-center hover:bg-superficie-suave shrink-0"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div className="min-w-0">
                    <h2 className="text-[22px] font-bold text-texto leading-tight truncate">
                      Meus estudos
                    </h2>
                    <p className="text-[12px] text-texto-secundario">
                      Aulas favoritas e trilhas já concluídas.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {(
                  [
                    ['favoritas', `Favoritas (${favoriteLessonIds.length})`],
                    ['concluidas', `Concluídas (${completedLessonsCount})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setStudiesFilter(id)}
                    className={`nilo-botao min-h-[44px] px-4 rounded-full text-xs font-bold transition-colors ${
                      studiesFilter === id
                        ? 'bg-petroleo text-superficie'
                        : 'bg-superficie-suave text-texto hover:bg-divisor'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {studyLessons.length === 0 ? (
                <div className="nilo-cartao p-6 flex flex-col items-center gap-2.5 text-center">
                  <AvatarPortrait mood="analitico" size={48} alt="Nenhuma aula" />
                  <p className="text-[13px] font-bold text-texto">
                    {studiesFilter === 'favoritas'
                      ? 'Nenhuma aula favoritada ainda.'
                      : 'Nenhuma aula concluída ainda.'}
                  </p>
                  <p className="text-[12px] text-texto-secundario max-w-sm">
                    {studiesFilter === 'favoritas'
                      ? 'Toque no ícone de marcador em qualquer aula para salvá-la aqui.'
                      : 'Complete uma aula e o questionário para registrar seu progresso.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {studyLessons.map(({ lesson, module }) => (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => {
                        setActiveLesson(lesson);
                        setQuizFeedback('');
                      }}
                      className="nilo-cartao nilo-botao min-h-[72px] p-4 text-left flex items-center justify-between gap-3 hover:border-acao/50"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-acao truncate">
                          {module.track} · {lesson.durationMin} min
                        </p>
                        <p className="text-[14px] font-bold text-texto truncate mt-0.5">
                          {lesson.title}
                        </p>
                      </div>
                      <ChevronRight size={18} className="text-texto-secundario shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!activeLesson && !academiaToolView && (
            <>
              {/* Hero de resumo Continue aprendendo (sem barra XP) */}
              <button
                type="button"
                onClick={() => {
                  if (nextPendingEntry) {
                    setActiveLesson(nextPendingEntry.lesson);
                    setQuizFeedback('');
                  }
                }}
                className="nilo-botao w-full rounded-[16px] bg-superficie-suave border border-borda-sutil p-4 flex items-center gap-3.5 text-left hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
              >
                <AvatarPortrait
                  mood={progressPct === 100 ? 'conquista' : 'feliz'}
                  size={56}
                  alt="Mascote Nilo na Academia"
                  className="shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-bold text-texto truncate">
                      Continue aprendendo
                    </h2>
                    <ChevronRight size={18} className="text-texto-secundario shrink-0" />
                  </div>
                  <p className="text-[12px] text-texto-secundario mt-0.5 leading-snug">
                    {nextPendingEntry
                      ? `Você está na jornada ${nextPendingEntry.module.track}.`
                      : 'Você concluiu todas as jornadas disponíveis!'}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div className="flex-1 h-2 rounded-full bg-superficie border border-divisor overflow-hidden">
                      <div
                        className="h-full rounded-full bg-petroleo transition-all"
                        style={{ width: `${Math.max(6, progressPct)}%` }}
                      />
                    </div>
                    <span className="text-[12px] font-bold text-petroleo nilo-numero shrink-0">
                      {progressPct}%
                    </span>
                  </div>
                </div>
              </button>

              {/* Grade 3x3 simétrica Academia com ícones 24px e contraste AA */}
              <div className="grid grid-cols-3 gap-2.5">
                {academiaGrid.map(({ label, Icon, accentGold, onClick }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className="nilo-cartao nilo-botao p-3 flex flex-col items-center justify-center gap-2 min-h-[88px] hover:border-acao/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
                  >
                    <Icon
                      size={24}
                      className={accentGold ? 'text-dourado-texto' : 'text-petroleo'}
                    />
                    <span className="text-[11.5px] font-semibold text-texto text-center leading-tight line-clamp-1">
                      {label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Card Continuar aula */}
              {nextPendingEntry && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveLesson(nextPendingEntry.lesson);
                    setQuizFeedback('');
                  }}
                  className="nilo-cartao nilo-botao w-full p-4 flex items-center justify-between gap-3 text-left hover:border-acao/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
                      <Play size={22} className="ml-0.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-texto">Continuar aula</p>
                      <p className="text-[12px] text-texto-secundario truncate">
                        {nextPendingEntry.lesson.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 nilo-numero">
                    <span className="text-[12px] font-semibold text-texto-secundario">
                      {nextPendingEntry.lesson.durationMin} min
                    </span>
                    <ChevronRight size={18} className="text-texto-secundario" />
                  </div>
                </button>
              )}
            </>
          )}

          {!academiaToolView && (
            <div
              id="academia-trilhas"
              className="nilo-cartao p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-full bg-petroleo text-superficie flex items-center justify-center shrink-0">
                  <BookOpen size={24} />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-texto">
                    Trilhas da Academia Nilo
                  </h2>
                  <p className="text-[12px] text-texto-secundario">
                    Aulas, exemplos práticos e questionários de fixação.
                  </p>
                </div>
              </div>
              <div className="text-right nilo-numero">
                <p className="text-[11px] text-texto-secundario">Progresso total</p>
                <p className="text-[13px] font-bold text-petroleo">
                  {completedLessonsCount} de {totalLessonsCount} aulas concluídas
                </p>
              </div>
            </div>
          )}

          {activeLesson ? (
            <div className="nilo-cartao p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveLesson(null);
                      setQuizFeedback('');
                    }}
                    aria-label="Voltar às trilhas"
                    className="nilo-botao w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie-suave border border-divisor text-petroleo flex items-center justify-center hover:bg-divisor shrink-0"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <AvatarPortrait mood="focado" size={44} alt="Modo foco" className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-acao nilo-numero">
                      {activeLesson.durationMin} min de leitura
                      {FEATURES.xpGamification
                        ? ` · +${activeLesson.xpReward} XP · +${activeLesson.coinReward} moedas`
                        : ''}
                    </p>
                    <h3 className="text-[20px] font-bold text-texto break-words leading-tight">
                      {activeLesson.title}
                    </h3>
                  </div>
                </div>
                {onToggleFavoriteLesson && (
                  <button
                    type="button"
                    onClick={() => handleToggleFav(activeLesson)}
                    className={`nilo-botao min-h-[44px] px-4 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                      favoriteLessonIds.includes(activeLesson.id)
                        ? 'bg-petroleo text-superficie'
                        : 'bg-superficie-suave text-texto hover:bg-divisor'
                    }`}
                  >
                    <Bookmark size={16} />
                    <span>
                      {favoriteLessonIds.includes(activeLesson.id) ? 'Favorita' : 'Favoritar'}
                    </span>
                  </button>
                )}
              </div>

              <div className="space-y-3 text-[14px] text-texto leading-relaxed">
                {activeLesson.content.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
                <div className="rounded-[12px] bg-superficie-suave border border-divisor p-4 text-[12px] text-texto">
                  <strong className="block text-petroleo mb-1">Exemplo prático:</strong>
                  {activeLesson.practicalExample}
                </div>
              </div>

              <div className="pt-3 border-t border-divisor space-y-4">
                <h4 className="text-[16px] font-bold text-texto">
                  Questionário de fixação
                </h4>
                {activeLesson.quiz.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-[13px] font-bold text-texto">{q.prompt}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, idx) => (
                        <label
                          key={idx}
                          className="min-h-[44px] flex items-center gap-2.5 rounded-[12px] bg-fundo border border-divisor px-3.5 py-2.5 text-[12px] text-texto cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={quizAnswers[q.id] === idx}
                            onChange={() => {
                              setQuizAnswers(prev => ({ ...prev, [q.id]: idx }));
                              setQuizFeedback('');
                              setQuizReviewed(false);
                            }}
                            className="w-4 h-4 accent-petroleo"
                          />
                          <span className="min-w-0 break-words text-sm">{opt}</span>
                        </label>
                      ))}
                    </div>
                    {quizReviewed && <p className="text-sm leading-relaxed text-texto" role="status"><strong>{quizAnswers[q.id] === q.correctIndex ? 'Resposta correta. ' : 'Revise a resposta. '}</strong>{q.explanation}</p>}
                  </div>
                ))}

                {quizFeedback && (
                  <div className="rounded-xl bg-superficie-suave border border-borda-sutil p-3 flex items-center gap-2.5 text-[12px] font-bold text-petroleo">
                    <AvatarPortrait
                      mood={quizFeedback.startsWith('Parabéns') ? 'conquista' : 'analitico'}
                      size={32}
                      alt="Feedback Nilo"
                    />
                    <span>{quizFeedback}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleQuizSubmit(activeLesson)}
                  className="nilo-botao w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-[13px] font-semibold transition-colors"
                >
                  Validar respostas e concluir aula
                </button>
              </div>
            </div>
          ) : !academiaToolView ? (
            <div className="space-y-4">
              {ACADEMY_MODULES.map((mod) => (
                <div
                  key={mod.id}
                  className="nilo-cartao p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[12px] font-bold text-acao">
                        {mod.track} · {mod.level}
                      </p>
                      <h3 className="text-[16px] font-bold text-texto">{mod.title}</h3>
                      <p className="text-[12px] text-texto-secundario">{mod.description}</p>
                    </div>
                    {mod.lessons.every((l) =>
                      state.gamification.completedLessons.includes(l.id)
                    ) && (
                      <span className="flex items-center gap-1.5 text-[12px] font-bold text-positivo">
                        <Award size={18} />
                        Módulo concluído
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {mod.lessons.map((les) => {
                      const done = state.gamification.completedLessons.includes(les.id);
                      const isFav = favoriteLessonIds.includes(les.id);
                      return (
                        <div
                          key={les.id}
                          className="rounded-[12px] bg-superficie-suave border border-divisor p-2.5 flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveLesson(les);
                              setQuizFeedback('');
                            }}
                            className="nilo-botao flex-1 min-h-[44px] px-1 text-left flex items-center justify-between gap-2 min-w-0"
                          >
                            <div className="min-w-0">
                              <p className="text-[13px] font-bold text-texto truncate">
                                {les.title}
                              </p>
                              <p className="text-[11px] text-texto-secundario mt-0.5 nilo-numero">
                                {les.durationMin} min
                                {FEATURES.xpGamification ? ` · +${les.xpReward} XP` : ''}
                              </p>
                            </div>
                            {done ? (
                              <CheckCircle2 size={20} className="text-positivo shrink-0" />
                            ) : (
                              <BookOpen size={18} className="text-petroleo shrink-0" />
                            )}
                          </button>
                          {onToggleFavoriteLesson && (
                            <button
                              type="button"
                              onClick={() => handleToggleFav(les)}
                              aria-label={
                                isFav
                                  ? `Remover ${les.title} dos favoritos`
                                  : `Favoritar ${les.title}`
                              }
                              className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                isFav
                                  ? 'bg-petroleo text-superficie'
                                  : 'text-texto-secundario hover:bg-divisor'
                              }`}
                            >
                              <Bookmark size={18} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
