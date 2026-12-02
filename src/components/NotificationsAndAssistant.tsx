import React, { useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  CheckCheck,
  Coins,
  Megaphone,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { NiloAppState, NotificationItem, NotificationPrefs } from '../types/nilo';
import { useToast } from './ui/Toast';

function getNotificationBadge(category: NotificationItem['category']) {
  switch (category) {
    case 'Dividendos':
      return {
        Icon: Coins,
        cls: 'bg-superficie-suave text-dourado-texto border border-borda-sutil',
      };
    case 'Academia':
      return {
        Icon: Trophy,
        cls: 'bg-superficie-suave text-dourado-texto border border-borda-sutil',
      };
    case 'Cotações':
      return {
        Icon: ArrowUpRight,
        cls: 'bg-superficie-suave text-positivo border border-borda-sutil',
      };
    case 'Aportes':
      return {
        Icon: Sparkles,
        cls: 'bg-superficie-suave text-acao border border-borda-sutil',
      };
    case 'Vencimentos':
    case 'Orçamento':
      return {
        Icon: CalendarClock,
        cls: 'bg-superficie-suave text-negativo border border-borda-sutil',
      };
    case 'Reserva':
    case 'Metas':
      return {
        Icon: ShieldAlert,
        cls: 'bg-superficie-suave text-positivo border border-borda-sutil',
      };
    default:
      return {
        Icon: Megaphone,
        cls: 'bg-superficie-suave text-petroleo border border-borda-sutil',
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
  const toast = useToast();
  const [filterCat, setFilterCat] = useState<'Todas' | 'Não lidas' | 'Preferências'>('Todas');

  if (!open) return null;

  const list = state.notifications.filter((n) =>
    filterCat === 'Não lidas' ? !n.read : true
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-texto/50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Central de notificações"
    >
      <div className="w-full max-w-md bg-fundo text-texto h-full flex flex-col shadow-2xl border-l border-borda-sutil">
        <div className="bg-superficie border-b border-borda-sutil text-texto p-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </span>
            <h2 className="font-display text-base font-bold">Notificações</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onMarkAllRead();
                toast.info('Notificações marcadas como lidas.');
              }}
              className="nilo-botao min-h-[44px] px-3 rounded-xl hover:bg-fundo text-xs font-bold text-acao flex items-center gap-1"
            >
              <CheckCheck className="w-4 h-4" />
              Lidas
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-fundo text-texto-secundario"
              aria-label="Fechar notificações"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 border-b border-divisor bg-superficie">
          <div className="p-1 rounded-2xl bg-fundo border border-divisor flex gap-1">
            {(['Todas', 'Não lidas', 'Preferências'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterCat(tab)}
                className={`nilo-botao flex-1 min-h-[44px] px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                  filterCat === tab
                    ? 'bg-petroleo text-superficie'
                    : 'text-texto-secundario hover:text-petroleo'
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
              <p className="text-xs text-texto-secundario mb-2">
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
                  ['academia', 'Academia e estudos'],
                ] as [keyof NotificationPrefs, string][]
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="min-h-[48px] flex items-center justify-between rounded-[16px] bg-superficie border border-divisor p-3.5 text-xs font-bold cursor-pointer"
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
                    className="w-5 h-5 accent-petroleo"
                  />
                </label>
              ))}
            </div>
          ) : list.length === 0 ? (
            <p className="text-xs text-center text-texto-secundario py-8">
              Nenhuma notificação nesta visualização.
            </p>
          ) : (
            list.map((n) => {
              const badge = getNotificationBadge(n.category);
              const CatIcon = badge.Icon;
              return (
                <div
                  key={n.id}
                  className={`rounded-[16px] p-3.5 border transition-colors flex items-start gap-3 ${
                    n.read
                      ? 'bg-superficie/80 border-divisor'
                      : 'bg-superficie border-borda-sutil'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${badge.cls}`}
                  >
                    <CatIcon className="w-5 h-5" />
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-texto leading-snug">
                          {n.title}
                        </h3>
                        <p className="text-[11px] font-semibold text-acao mt-0.5">
                          {n.category} · {n.timestamp}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(n.id)}
                            className="min-h-[44px] text-[11px] font-bold text-acao px-2.5 py-1 rounded-lg hover:bg-fundo"
                          >
                            Lida
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(n.id);
                            toast.info('Notificação removida.');
                          }}
                          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-negativo hover:bg-fundo"
                          aria-label="Excluir notificação"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-texto mt-1">{n.message}</p>
                    {n.sourceNote && (
                      <p className="text-[10px] text-texto-secundario mt-1">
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
