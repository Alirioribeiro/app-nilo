import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  Lock,
  LogIn,
  LogOut,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { NiloMascotLogo } from './AvatarPortrait';

interface AuthScreenProps {
  open: boolean;
  onClose: () => void;
  authUser: { uid: string; email: string; displayName: string } | null;
  authError: string;
  lgpdAccepted: boolean;
  onAcceptLgpd: (accepted: boolean) => void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onExportBackup: () => void;
  onDeleteAllAccountData: () => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  open,
  onClose,
  authUser,
  authError,
  lgpdAccepted,
  onAcceptLgpd,
  onSignInGoogle,
  onSignOutGoogle,
  onExportBackup,
  onDeleteAllAccountData,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    try {
      await onSignInGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDeleteAllAccountData();
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01181C]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Conta e acesso ao Nilo"
    >
      <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-[#EEF6F7] dark:bg-[#032127] text-[#03454F] dark:text-[#E4F5F6] border border-[#E2EFF0] dark:border-[#0E4A54] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Cabeçalho */}
        <div className="relative bg-white dark:bg-[#052E36] border-b border-[#E2EFF0] dark:border-[#0E4A54] text-[#03454F] dark:text-white px-5 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar tela de conta"
            className="absolute right-3 top-3 min-w-[48px] min-h-[48px] rounded-full bg-[#EEF6F7] dark:bg-[#083842] hover:bg-[#E4F5F6] dark:hover:bg-[#0A4A56] text-[#4E6F75] dark:text-[#9AC9CE] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5 pr-12">
            <NiloMascotLogo size={54} className="shrink-0" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#007E89] dark:text-[#00D2D6]">
                Nilo Finanças & Investimentos
              </span>
              <h2 className="font-display text-xl font-extrabold leading-tight mt-0.5">
                {authUser ? `Olá, ${authUser.displayName}` : 'Acesse sua Conta Nilo'}
              </h2>
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
                {authUser
                  ? 'Sincronização em nuvem ativa com criptografia de transporte.'
                  : 'Sincronize sua carteira entre Android e Web ou use no modo local.'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {authUser && authError && <p role="alert" className="text-red-600 text-xs px-4">{authError}</p>}
          {authUser ? (
            <div className="space-y-3">
              <div className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-2 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#03454F] dark:text-[#00D2D6]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Conta Google conectada</span>
                </div>
                <p className="text-xs text-[#4E6F75] dark:text-[#B9E5E8] break-all">
                  {authUser.email}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#03454F] dark:text-[#E4F5F6]">
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] px-2.5 py-1 font-semibold">
                    <Cloud className="w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6]" />
                    Nuvem + Cache Offline
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#EEF6F7] dark:bg-[#03262D] border border-[#E2EFF0] dark:border-[#0E4A54] px-2.5 py-1 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#007E89] dark:text-[#00D2D6]" />
                    LGPD Ativo
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="min-h-[48px] px-4 rounded-full bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-bold text-[#03454F] dark:text-[#E4F5F6] flex items-center justify-center gap-2 hover:bg-[#EEF6F7] dark:hover:bg-[#083842] transition-colors"
                >
                  <Download className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6]" />
                  Exportar Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOutGoogle()}
                  className="min-h-[48px] px-4 rounded-full bg-[#007E89] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da Conta
                </button>
              </div>

              <div className="pt-2 border-t border-[#E2EFF0] dark:border-[#0E4A54]">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full min-h-[48px] px-4 rounded-full bg-rose-500/10 border border-rose-500/25 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-2 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir meus dados da nuvem e aparelho (LGPD)
                  </button>
                ) : (
                  <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3.5 space-y-2.5">
                    <p className="text-xs font-bold text-rose-800 dark:text-rose-200">
                      Deseja apagar permanentemente seus dados locais e na nuvem?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleDelete()}
                        className="flex-1 min-h-[48px] rounded-full bg-rose-600 text-white text-xs font-extrabold disabled:opacity-60"
                      >
                        {deleting ? 'Excluindo...' : 'Confirmar exclusão'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="flex-1 min-h-[48px] rounded-full bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-bold"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] p-4 space-y-2.5 text-xs shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
                <div className="flex items-start gap-2.5">
                  <Cloud className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0 mt-0.5" />
                  <span>
                    <strong>Backup automático:</strong> carteira, lançamentos, metas e avatar salvos na sua conta.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0 mt-0.5" />
                  <span>
                    <strong>Funciona offline no Android:</strong> consulte carteira, calculadoras e lançamentos mesmo sem internet.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[#007E89] dark:text-[#00D2D6] shrink-0 mt-0.5" />
                  <span>
                    <strong>Privacidade LGPD:</strong> nenhum valor em R$ da sua carteira é exibido na comunidade.
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-[20px] bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] px-4 py-3 text-xs cursor-pointer min-h-[48px]">
                <input
                  type="checkbox"
                  checked={lgpdAccepted}
                  onChange={(e) => onAcceptLgpd(e.target.checked)}
                  className="w-5 h-5 mt-0.5 accent-[#007E89] shrink-0"
                />
                <span className="leading-relaxed">
                  Concordo com o tratamento local e em nuvem dos meus registros financeiros conforme a Política de Privacidade (LGPD).
                </span>
              </label>

              {authError && (
                <p className="rounded-xl bg-rose-500/15 border border-rose-500/25 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {authError}
                </p>
              )}

              <button
                type="button"
                disabled={signingIn || !lgpdAccepted}
                onClick={() => void handleGoogleLogin()}
                className="w-full min-h-[52px] px-4 rounded-full bg-[#007E89] hover:bg-[#006973] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(3,61,70,0.14)] disabled:opacity-55 transition-all"
              >
                <LogIn className="w-4 h-4" />
                {signingIn ? 'Conectando...' : 'Entrar com Google'}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[48px] px-4 rounded-full bg-white dark:bg-[#052E36] border border-[#E2EFF0] dark:border-[#0E4A54] text-xs font-bold text-[#03454F] dark:text-[#E4F5F6] hover:bg-[#EEF6F7] dark:hover:bg-[#083842] transition-colors"
              >
                Continuar no modo local offline
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
