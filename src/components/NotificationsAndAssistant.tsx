import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  CheckCheck,
  Coins,
  Megaphone,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { NiloAppState, NotificationItem, NotificationPrefs } from '../types/nilo';
import { runRuleBasedAssistant } from '../utils/finance';
import { NiloMascotLogo } from './MascotAvatarSVG';

function getNotificationBadge(category: NotificationItem['category']) {
  switch (category) {
    case 'Dividendos':
      return {
        Icon: Coins,
        cls: 'bg-amber-500/20 text-amber-600 dark:text-amber-300',
      };
    case 'Academia':
      return {
        Icon: Trophy,
        cls: 'bg-amber-500/20 text-amber-600 dark:text-amber-300',
      };
    case 'Cotações':
      return {
        Icon: ArrowUpRight,
        cls: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300',
      };
    case 'Aportes':
      return {
        Icon: Sparkles,
        cls: 'bg-[#00D2D6]/20 text-[#007E89] dark:text-[#00D2D6]',
      };
    case 'Vencimentos':
    case 'Orçamento':
      return {
        Icon: CalendarClock,
        cls: 'bg-rose-500/20 text-rose-600 dark:text-rose-300',
      };
    case 'Reserva':
    case 'Metas':
      return {
        Icon: ShieldAlert,
        cls: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300',
      };
    default:
      return {
        Icon: Megaphone,
        cls: 'bg-violet-500/20 text-violet-600 dark:text-violet-300',
      };
  }
}

export const NotificationsDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  state: NiloAppState;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
  onUpdatePrefs: (prefs: NotificationPrefs) => void;
}> = ({
  open,
  onClose,
  state,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onUpdatePrefs,
}) => {
  const [filterCat, setFilterCat] = useState<'Todas' | 'Não lidas' | 'Preferências'>('Todas');

  if (!open) return null;

  const list = state.notifications.filter((n) =>
    filterCat === 'Não lidas' ? !n.read : true
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Central de notificações"
    >
      <div className="w-full max-w-md bg-[#F2F9F9] dark:bg-[#032127] text-[#043840] dark:text-[#E4F5F6] h-full flex flex-col shadow-2xl border-l border-[#DCEEEF] dark:border-[#0E4A54]">
        <div className="bg-white dark:bg-[#03262D] border-b border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </span>
            <h2 className="font-display text-base font-extrabold">Notificações</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[48px] sm:min-h-[38px] px-2.5 rounded-xl hover:bg-[#F4FAFA] dark:hover:bg-[#05363F] text-xs font-bold text-[#007E89] dark:text-[#00D2D6] flex items-center gap-1"
            >
              <CheckCheck className="w-4 h-4" />
              Lidas
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] min-w-[48px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#F4FAFA] dark:hover:bg-[#05363F] text-[#4E6F75] dark:text-[#9AC9CE]"
              aria-label="Fechar notificações"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 border-b border-[#DCEEEF] dark:border-[#0E4A54] bg-white dark:bg-[#03262D]">
          <div className="p-1 rounded-2xl bg-[#E5F3F4] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] flex gap-1">
            {(['Todas', 'Não lidas', 'Preferências'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterCat(tab)}
                className={`flex-1 min-h-[48px] sm:min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                  filterCat === tab
                    ? 'bg-[#033D46] text-white dark:bg-[#00B8BD] dark:text-[#022A31] shadow-sm'
                    : 'text-[#4E6F75] dark:text-[#9AC9CE]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filterCat === 'Preferências' ? (
            <div className="space-y-2">
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mb-2">
                Configure quais categorias exibem alertas internos no Nilo.
              </p>
              {(
                [
                  ['vencimentos', 'Vencimentos de contas'],
                  ['orcamento', 'Alertas de orçamento'],
                  ['metas', 'Metas financeiras'],
                  ['reserva', 'Reserva de emergência'],
                  ['aportes', 'Sugestões de aportes'],
                  ['cotacoes', 'Atualizações manuais de cotações'],
                  ['dividendos', 'Dividendos e proventos'],
                  ['academia', 'Academia e conquistas'],
                ] as [keyof NotificationPrefs, string][]
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-2xl bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] p-3.5 text-xs font-bold cursor-pointer shadow-[0_2px_10px_rgba(3,61,70,0.04)]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={state.notificationPrefs[key]}
                    onChange={(e) =>
                      onUpdatePrefs({
                        ...state.notificationPrefs,
                        [key]: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#007E89]"
                  />
                </label>
              ))}
            </div>
          ) : list.length === 0 ? (
            <p className="text-xs text-center text-[#4E6F75] dark:text-[#9AC9CE] py-8">
              Nenhuma notificação nesta visualização.
            </p>
          ) : (
            list.map((n) => {
              const badge = getNotificationBadge(n.category);
              const CatIcon = badge.Icon;
              return (
                <div
                  key={n.id}
                  className={`rounded-[20px] p-3.5 border transition-colors flex items-start gap-3 ${
                    n.read
                      ? 'bg-white/75 dark:bg-[#05363F]/65 border-[#DCEEEF] dark:border-[#0E4A54]'
                      : 'bg-white dark:bg-[#05363F] border-[#00B8BD]/45 dark:border-[#00D2D6]/35 shadow-[0_2px_10px_rgba(3,61,70,0.04)]'
                  }`}
                >
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${badge.cls}`}>
                    <CatIcon className="w-5 h-5" />
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-xs font-extrabold text-[#043840] dark:text-white leading-snug">
                          {n.title}
                        </h3>
                        <p className="text-[11px] font-semibold text-[#007E89] dark:text-[#00D2D6] mt-0.5">
                          {n.category} · {n.timestamp}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(n.id)}
                            className="min-h-[48px] sm:min-h-[34px] text-[11px] font-bold text-[#007E89] dark:text-[#00D2D6] px-2.5 py-1 rounded-lg hover:bg-[#F4FAFA] dark:hover:bg-[#032930]"
                          >
                            Lida
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDelete(n.id)}
                          className="min-w-[48px] min-h-[48px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-xl text-rose-600 hover:bg-rose-500/10"
                          aria-label="Excluir notificação"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#102F38] dark:text-[#E4F5F6] mt-1">{n.message}</p>
                    {n.sourceNote && (
                      <p className="text-[10px] text-[#4E6F75] dark:text-[#9AC9CE] mt-1">
                        Origem: {n.sourceNote}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const AssistantModal: React.FC<{
  open: boolean;
  onClose: () => void;
  state: NiloAppState;
}> = ({ open, onClose, state }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<
    { id: string; sender: 'user' | 'nilo'; title?: string; text: string; disclaimer?: string }[]
  >(() => {
    const welcome = runRuleBasedAssistant('ajuda', state);
    return [
      {
        id: 'init',
        sender: 'nilo',
        title: welcome.title,
        text: welcome.answer,
        disclaimer: welcome.disclaimer,
      },
    ];
  });

  if (!open) return null;

  const ask = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const res = runRuleBasedAssistant(trimmed, state);
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: trimmed },
      {
        id: `n_${Date.now() + 1}`,
        sender: 'nilo',
        title: res.title,
        text: res.answer,
        disclaimer: res.disclaimer,
      },
    ]);
    setInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Assistente Educativo Nilo"
    >
      <div className="w-full max-w-lg bg-[#F2F9F9] dark:bg-[#032127] text-[#043840] dark:text-[#E4F5F6] rounded-t-3xl sm:rounded-3xl h-[82vh] sm:h-[600px] flex flex-col overflow-hidden shadow-2xl border border-[#DCEEEF] dark:border-[#0E4A54]">
        <div className="bg-white dark:bg-[#03262D] border-b border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NiloMascotLogo size={36} />
            <div>
              <h2 className="font-display text-sm font-extrabold">Assistente Educativo Nilo</h2>
              <p className="text-[11px] text-[#4E6F75] dark:text-[#9AC9CE]">
                Motor determinístico por regras locais · Sem IA externa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] min-w-[48px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-xl hover:bg-[#F4FAFA] dark:hover:bg-[#05363F] text-[#4E6F75] dark:text-[#9AC9CE]"
            aria-label="Fechar assistente"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 p-3 border-b border-[#DCEEEF] dark:border-[#0E4A54] bg-white dark:bg-[#03262D]">
          {[
            'Analisar minha reserva',
            'Resumo da carteira',
            'Explicar Graham e Bazin',
            'Como está meu orçamento?',
            'Avaliar riscos',
          ].map((quick) => (
            <button
              key={quick}
              type="button"
              onClick={() => ask(quick)}
              className="min-h-[48px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] text-[11px] font-bold text-[#043840] dark:text-[#E4F5F6] hover:bg-[#E5F3F4] dark:hover:bg-[#074752]"
            >
              {quick}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'ml-10 bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31]'
                  : 'mr-6 bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] text-[#043840] dark:text-[#E4F5F6] shadow-[0_2px_10px_rgba(3,61,70,0.04)]'
              }`}
            >
              {m.title && (
                <p className="font-display text-sm font-extrabold text-[#007E89] dark:text-[#00D2D6] mb-1">
                  {m.title}
                </p>
              )}
              <p className="whitespace-pre-line">{m.text}</p>
              {m.disclaimer && (
                <p className="mt-2 pt-1.5 border-t border-[#DCEEEF] dark:border-[#0E4A54] text-[10px] text-[#4E6F75] dark:text-[#9AC9CE]">
                  {m.disclaimer}
                </p>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="p-3 border-t border-[#DCEEEF] dark:border-[#0E4A54] flex gap-2 bg-white dark:bg-[#03262D]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte sobre reserva, carteira, P/VP, orçamento..."
            className="flex-1 min-h-[48px] sm:min-h-[42px] px-3.5 rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] text-xs"
          />
          <button
            type="submit"
            className="min-h-[48px] sm:min-h-[42px] px-4 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
};
