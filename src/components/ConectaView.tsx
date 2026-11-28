import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart2,
  BookOpen,
  Bot,
  CheckCircle2,
  Coins,
  Flag,
  Heart,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  Trophy,
  UserX,
} from 'lucide-react';
import { ACADEMY_MODULES, EDUCATIONAL_CHALLENGES } from '../data/initialState';
import { AcademyLesson, MainTab, NiloAppState } from '../types/nilo';
import {
  computePortfolioSummary,
  formatNumber,
  getLevelInfo,
} from '../utils/finance';
import { AllocationDonut } from './Charts';
import { Avatar3DViewer } from './Avatar3DViewer';
import { NiloMascotLogo } from './MascotAvatarSVG';

export type ConectaSubTab = 'feed' | 'carteiras' | 'jornada' | 'academia';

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

interface ConectaViewProps {
  state: NiloAppState;
  subTab: ConectaSubTab;
  onChangeSubTab: (t: ConectaSubTab) => void;
  onAddPost: (content: string, group: string, includeAllocation: boolean) => void;
  onToggleLikePost: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onReportPost: (postId: string) => void;
  onBlockAuthor: (authorName: string) => void;
  onCompleteLessonQuiz: (lesson: AcademyLesson) => void;
  onCompleteChallenge: (challengeId: string, xp: number, coins: number, title: string) => void;
  onNavigateTab: (tab: MainTab, subview?: string) => void;
  onOpenAssistant?: () => void;
  isAuthenticated?: boolean;
}

export const ConectaView: React.FC<ConectaViewProps> = ({
  state,
  subTab,
  onChangeSubTab,
  onAddPost,
  onToggleLikePost,
  onAddComment,
  onReportPost,
  onBlockAuthor,
  onCompleteLessonQuiz,
  onCompleteChallenge,
  onNavigateTab,
  onOpenAssistant,
  isAuthenticated = false,
}) => {
  const [groupFilter, setGroupFilter] = useState('Todos');
  const [postDraft, setPostDraft] = useState('');
  const [postGroup, setPostGroup] = useState('Iniciantes');
  const [sharePctInPost, setSharePctInPost] = useState(false);
  const [safetyWarning, setSafetyWarning] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [activeLesson, setActiveLesson] = useState<AcademyLesson | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<string>('');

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
    const allCorrect = lesson.quiz.every(
      (q) => quizAnswers[q.id] === q.correctIndex
    );
    if (!allCorrect) {
      setQuizFeedback(
        'Algumas respostas ainda precisam de revisão. Leia o conteúdo e tente novamente.'
      );
      return;
    }
    const alreadyDone = state.gamification.passedQuizzes.includes(lesson.id);
    onCompleteLessonQuiz(lesson);
    setQuizFeedback(
      alreadyDone
        ? 'Revisão concluída! As recompensas desta aula já foram creditadas anteriormente.'
        : `Parabéns! Aula aprovada: +${lesson.xpReward} XP e +${lesson.coinReward} moedas creditadas.`
    );
  };

  const totalLessonsCount = ACADEMY_MODULES.reduce(
    (sum, m) => sum + m.lessons.length,
    0
  );
  const completedLessonsCount = state.gamification.completedLessons.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#03454F] dark:text-white leading-tight">
            Conecta
          </h1>
          <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
            Comunidade, jornada e academia Nilo.
          </p>
        </div>
      </div>

      {/* Sub-abas: segmentada no mobile e pills no desktop */}
      <div className="p-1 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] grid grid-cols-4 lg:flex lg:flex-wrap lg:bg-transparent lg:dark:bg-transparent lg:border-0 lg:p-0 items-center gap-1 lg:gap-2">
        {(
          [
            ['feed', 'Comunidade', 'Feed'],
            ['carteiras', 'Carteiras %', 'Carteiras'],
            ['jornada', 'Jornada', 'Jornada'],
            ['academia', 'Academia', 'Academia'],
          ] as [ConectaSubTab, string, string][]
        ).map(([id, label, shortLabel]) => (
          <button
            key={id}
            type="button"
            onClick={() => onChangeSubTab(id)}
            className={`min-h-[48px] sm:min-h-[38px] lg:flex-initial px-1 sm:px-3 lg:px-4 py-1.5 lg:py-2 rounded-full text-[11px] sm:text-xs font-bold whitespace-nowrap truncate transition-all ${
              subTab === id
                ? 'bg-[#007E89] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-xs'
                : 'text-[#4E6F75] dark:text-[#9DE2E8] hover:bg-white/70 dark:hover:bg-[#052E36] lg:bg-white lg:dark:bg-[#052E36] lg:border lg:border-[#E2EFF0] lg:dark:border-[#0E4A54]'
            }`}
          >
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {subTab === 'feed' && (
        <div className="space-y-3.5">
          {/* Caixa de publicação */}
          <form
            onSubmit={handlePublish}
            className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-3"
          >
            <div className="flex items-start gap-3">
              <NiloMascotLogo size={40} className="shrink-0 mt-0.5" />
              <textarea
                rows={2}
                value={postDraft}
                onChange={(e) => setPostDraft(e.target.value)}
                placeholder="No que você está pensando? Compartilhe uma análise educativa..."
                className="flex-1 p-3 rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#00B8BD]"
              />
            </div>
            {safetyWarning && (
              <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                {safetyWarning}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={postGroup}
                  onChange={(e) => setPostGroup(e.target.value)}
                  className="min-h-[48px] sm:min-h-[38px] px-3 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-bold text-[#03454F] dark:text-[#E4F5F6]"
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
                  className={`min-h-[48px] sm:min-h-[38px] px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    sharePctInPost
                      ? 'bg-[#007E89] text-white'
                      : 'bg-[#EEF6F7] dark:bg-[#03262D] text-[#47636B] dark:text-[#9AC9CE]'
                  }`}
                  title="Anexar distribuição da carteira em %"
                >
                  <BarChart2 className="w-4 h-4" />
                  <span>{sharePctInPost ? 'Carteira % anexa' : 'Anexar %'}</span>
                </button>
              </div>
              <button
                type="submit"
                className="min-h-[48px] sm:min-h-[38px] px-5 py-1.5 rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] dark:text-[#022A31] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {isAuthenticated ? 'Publicar' : 'Nota local'}
              </button>
            </div>
          </form>

          {/* Filtro por grupos */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`min-h-[48px] sm:min-h-[36px] px-3.5 py-1 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  groupFilter === g
                    ? 'bg-[#007E89] text-white dark:bg-[#00B8BD] dark:text-[#022A31]'
                    : 'bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#4E6F75] dark:text-[#9AC9CE]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {!isAuthenticated && (
            <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] px-4 py-3 flex items-center gap-2.5 text-xs text-[#03454F] dark:text-[#E4F5F6]">
              <ShieldAlert className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
              <span>
                Modo Local · Entre com Google em Menu → Configurações para publicar na comunidade para todos.
              </span>
            </div>
          )}

          {/* Feed de publicações com divisórias limpas */}
          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] overflow-hidden">
            {visiblePosts.map((post) => (
              <article
                key={post.id}
                className="p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {post.isOfficial ? (
                      <NiloMascotLogo size={38} className="shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#007E89] text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0">
                        {post.authorName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <strong className="font-display text-sm text-[#03454F] dark:text-white truncate">
                          {post.authorName}
                        </strong>
                        {post.isOfficial && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] truncate">
                        {post.group} · {post.createdAt}
                      </p>
                    </div>
                  </div>

                  {!post.isOfficial && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReportPost(post.id)}
                        className="min-w-[48px] min-h-[48px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-full text-[#4E6F75] hover:text-rose-600 hover:bg-rose-500/10"
                        title="Denunciar conteúdo"
                        aria-label="Denunciar publicação"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onBlockAuthor(post.authorName)}
                        className="min-w-[48px] min-h-[48px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-full text-[#4E6F75] hover:text-rose-600 hover:bg-rose-500/10"
                        title="Bloquear autor"
                        aria-label="Bloquear autor"
                      >
                        <UserX className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-sm text-[#102F38] dark:text-[#E4F5F6] leading-relaxed">
                  {post.content}
                </p>

                {post.sharedAllocation && post.sharedAllocation.length > 0 && (
                  <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] text-[#03454F] dark:text-white p-3.5 space-y-2.5 border border-[#E2EFF0] dark:border-[#0E4A54]">
                    <p className="text-[11px] font-bold text-[#007E89] dark:text-[#9DE2E8]">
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
                            className="w-full rounded-t-md bg-gradient-to-t from-[#03454F] to-[#00B8BD]"
                            style={{ height: `${Math.max(18, Math.min(100, s.pct))}%` }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs tabular-nums">
                      {post.sharedAllocation.map((s) => (
                        <span key={s.label}>
                          {s.label}: <strong className="text-[#007E89] dark:text-[#00D2D6]">{formatNumber(s.pct, 1)}%</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-4 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => onToggleLikePost(post.id)}
                    className={`flex items-center gap-1.5 min-h-[48px] sm:min-h-[36px] px-3 rounded-full font-bold ${
                      post.likedByMe
                        ? 'text-[#007E89] dark:text-[#00D2D6] bg-[#E4F5F6] dark:bg-[#083842]'
                        : 'text-[#4E6F75] dark:text-[#9AC9CE] hover:bg-[#EEF6F7] dark:hover:bg-[#083842]'
                    }`}
                  >
                    <Heart className="w-4 h-4" />
                    <span className="tabular-nums">{post.likes}</span>
                  </button>
                  <span className="flex items-center gap-1.5 text-[#4E6F75] dark:text-[#9AC9CE] tabular-nums">
                    <MessageSquare className="w-4 h-4" />
                    {post.comments.length} comentários
                  </span>
                </div>

                {post.comments.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                    {post.comments.map((c) => (
                      <div key={c.id} className="text-xs bg-[#EEF6F7] dark:bg-[#03262D] rounded-xl px-3 py-2">
                        <strong className="text-[#03454F] dark:text-white">{c.author}:</strong>{' '}
                        <span className="text-[#102F38] dark:text-[#E4F5F6]">{c.text}</span>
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
                    className="flex-1 min-h-[48px] sm:min-h-[38px] px-3.5 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs"
                  />
                  <button
                    type="submit"
                    className="min-h-[48px] sm:min-h-[38px] px-4 rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] dark:text-[#022A31] text-white text-xs font-bold transition-colors"
                  >
                    Enviar
                  </button>
                </form>
              </article>
            ))}
          </div>
        </div>
      )}

      {subTab === 'carteiras' && (
        <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                Prévia de Carteira Compartilhável (Somente %)
              </h2>
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                Por privacidade e segurança (LGPD), valores em R$ permanecem privados. Apenas percentuais são incluídos ao publicar no Conecta.
              </p>
            </div>
            <Lock className="w-5 h-5 text-[#007E89] dark:text-[#00D2D6] shrink-0" />
          </div>

          <AllocationDonut
            items={portfolio.allocationByClass}
            centerLabel="%"
            hideValues={true}
          />

          <div className="pt-3 border-t border-[#E2EFF0] dark:border-[#0E4A54] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
              Ativos: {portfolio.positions.map((p) => `${p.ticker} (${formatNumber(p.allocationPct, 0)}%)`).join(' · ')}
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
              className="w-full sm:w-auto min-h-[48px] sm:min-h-[42px] px-5 py-2 rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] dark:text-[#022A31] text-white text-xs font-bold transition-colors"
            >
              Compartilhar composição em % no feed
            </button>
          </div>
        </div>
      )}

      {subTab === 'jornada' && (
        <div className="space-y-4">
          <div className="rounded-[24px] bg-white dark:bg-[#052E36] text-[#03454F] dark:text-white p-4 sm:p-5 flex flex-col md:flex-row items-center gap-4 sm:gap-5 border border-[#E2EFF0] dark:border-[#0E4A54]">
            <div className="w-full md:w-52 shrink-0 rounded-2xl overflow-hidden">
              <Avatar3DViewer
                avatar={state.avatar}
                celebrating={state.gamification.xp >= 1000}
                heightClass="h-40 sm:h-44"
                compact
              />
            </div>
            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#007E89] dark:text-[#9DE2E8]">Nível {levelInfo.level}</p>
                  <h2 className="font-display text-2xl font-extrabold text-[#03454F] dark:text-white">
                    {levelInfo.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-[#EEF6F7] dark:bg-[#083842] border border-[#E2EFF0] dark:border-[#0E4A54] px-3.5 py-2 tabular-nums">
                  <Coins className="w-4 h-4 text-[#D99B26]" />
                  <span className="font-display text-xs font-extrabold text-[#03454F] dark:text-[#7CE8EC]">
                    {state.gamification.coins} moedas
                  </span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs tabular-nums mb-1 text-[#4E6F75] dark:text-[#DCF5F7]">
                  <span>{state.gamification.xp} XP acumulado</span>
                  <span>Meta nível seguinte: {levelInfo.nextLevelXp} XP</span>
                </div>
                <div className="h-2 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#007E89] dark:bg-[#00B8BD]"
                    style={{ width: `${levelInfo.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab('menu', 'avatar')}
                  className="min-h-[48px] sm:min-h-[40px] px-4 py-2 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-extrabold"
                >
                  Personalizar Avatar
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('menu', 'loja')}
                  className="min-h-[48px] sm:min-h-[40px] px-4 py-2 rounded-full bg-[#EEF6F7] dark:bg-[#083842] text-[#03454F] dark:text-white text-xs font-bold hover:brightness-95"
                >
                  Abrir Loja Nilo
                </button>
                {onOpenAssistant && (
                  <button
                    type="button"
                    onClick={onOpenAssistant}
                    className="min-h-[48px] sm:min-h-[40px] px-4 py-2 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] text-[#007E89] dark:text-[#00D2D6] text-xs font-bold flex items-center gap-1.5"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Assistente Nilo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#F6C85F]" />
              <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                Missões e Desafios Educativos
              </h3>
            </div>
            <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
              Recompensas valorizam educação, orçamento e reserva de emergência — nunca frequência de negociação ou valor investido.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {EDUCATIONAL_CHALLENGES.map((ch) => {
                const done = state.gamification.completedChallenges.includes(ch.id);
                return (
                  <div
                    key={ch.id}
                    className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] p-4 flex flex-col justify-between gap-3 border border-[#E2EFF0] dark:border-[#0E4A54]"
                  >
                    <div>
                      <p className="text-[11px] font-bold text-[#007E89] dark:text-[#00D2D6]">
                        {ch.category} · +{ch.xpReward} XP · +{ch.coinReward} moedas
                      </p>
                      <h4 className="font-display text-sm font-extrabold text-[#03454F] dark:text-white mt-0.5">
                        {ch.title}
                      </h4>
                      <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-1">
                        {ch.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={done}
                      onClick={() =>
                        onCompleteChallenge(ch.id, ch.xpReward, ch.coinReward, ch.title)
                      }
                      className={`min-h-[48px] sm:min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 ${
                        done
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default'
                          : 'bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] dark:text-[#022A31] text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {done ? 'Missão concluída' : 'Registrar conclusão'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5">
            <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white mb-2">
              Histórico de progresso
            </h3>
            <ul className="divide-y divide-[#E2EFF0] dark:divide-[#0E4A54] text-xs">
              {state.gamification.history.slice(0, 8).map((h) => (
                <li key={h.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span>{h.label}</span>
                  <span className="font-bold text-[#007E89] dark:text-[#00D2D6] tabular-nums shrink-0">
                    +{h.xp} XP · +{h.coins} moedas
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {subTab === 'academia' && (
        <div className="space-y-4">
          <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-[#007E89] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#03454F] dark:text-white">
                  Academia Nilo
                </h2>
                <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                  Trilhas progressivas com aulas, exemplos, questionários e certificado interno.
                </p>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">Progresso total</p>
              <p className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                {completedLessonsCount} de {totalLessonsCount} aulas concluídas
              </p>
            </div>
          </div>

          {activeLesson ? (
            <div className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#007E89] dark:text-[#00D2D6]">
                    {activeLesson.durationMin} min · +{activeLesson.xpReward} XP · +{activeLesson.coinReward} moedas
                  </p>
                  <h3 className="font-display text-xl font-extrabold text-[#03454F] dark:text-white">
                    {activeLesson.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveLesson(null);
                    setQuizFeedback('');
                  }}
                  className="min-h-[48px] sm:min-h-[38px] px-4 rounded-full bg-[#EEF6F7] dark:bg-[#03262D] text-xs font-bold"
                >
                  Voltar às trilhas
                </button>
              </div>

              <div className="space-y-3 text-sm text-[#102F38] dark:text-[#E4F5F6] leading-relaxed">
                {activeLesson.content.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
                <div className="rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 text-xs">
                  <strong className="block text-[#03454F] dark:text-[#00D2D6] mb-1">
                    Exemplo prático:
                  </strong>
                  {activeLesson.practicalExample}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2EFF0] dark:border-[#0E4A54] space-y-4">
                <h4 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                  Questionário de fixação
                </h4>
                {activeLesson.quiz.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-xs font-bold">{q.prompt}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, idx) => (
                        <label
                          key={idx}
                          className="min-h-[48px] sm:min-h-[40px] flex items-center gap-2.5 rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] px-3.5 py-2.5 text-xs cursor-pointer"
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={quizAnswers[q.id] === idx}
                            onChange={() =>
                              setQuizAnswers({ ...quizAnswers, [q.id]: idx })
                            }
                            className="w-4 h-4 accent-[#007E89]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                {quizFeedback && (
                  <p className="text-xs font-bold text-[#007E89] dark:text-[#00D2D6]">
                    {quizFeedback}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => handleQuizSubmit(activeLesson)}
                  className="w-full sm:w-auto min-h-[48px] sm:min-h-[44px] px-5 py-2 rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] dark:text-[#022A31] text-white text-xs font-bold transition-colors"
                >
                  Validar respostas e concluir aula
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {ACADEMY_MODULES.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-[24px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#007E89] dark:text-[#00D2D6]">
                        {mod.track} · {mod.level}
                      </p>
                      <h3 className="font-display text-base font-extrabold text-[#03454F] dark:text-white">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
                        {mod.description}
                      </p>
                    </div>
                    {mod.lessons.every((l) =>
                      state.gamification.completedLessons.includes(l.id)
                    ) && (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <Award className="w-4 h-4" />
                        Certificado Interno Emitido
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {mod.lessons.map((les) => {
                      const done = state.gamification.completedLessons.includes(les.id);
                      return (
                        <button
                          key={les.id}
                          type="button"
                          onClick={() => {
                            setActiveLesson(les);
                            setQuizFeedback('');
                          }}
                          className="min-h-[56px] rounded-2xl bg-[#EEF6F7] dark:bg-[#03262D] hover:bg-[#E4F5F6] dark:hover:bg-[#083842] p-3.5 text-left transition-colors flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#03454F] dark:text-white truncate">
                              {les.title}
                            </p>
                            <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
                              {les.durationMin} min · +{les.xpReward} XP
                            </p>
                          </div>
                          {done ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          ) : (
                            <Sparkles className="w-4 h-4 text-[#007E89] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
