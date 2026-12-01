import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  Lock,
  LogOut,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CLOUD_ENABLED } from '../services/cloud';
import { AvatarPortrait } from './AvatarPortrait';
import { useOnlineStatus } from './PWAInstallButton';

interface AuthScreenProps {
  open: boolean;
  onClose: () => void;
  authUser: { uid: string; email: string; displayName: string } | null;
  authError: string;
  lgpdAccepted: boolean;
  defaultName?: string;
  defaultEmail?: string;
  onAcceptLgpd: (accepted: boolean) => void;
  onSaveLocalProfile: (name: string, email?: string) => Promise<void>;
  onSignOutLocal: () => Promise<void>;
  onExportBackup: () => void;
  onDeleteAllAccountData: () => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  open,
  onClose,
  authUser,
  authError,
  lgpdAccepted,
  defaultName = '',
  defaultEmail = '',
  onAcceptLgpd,
  onSaveLocalProfile,
  onSignOutLocal,
  onExportBackup,
  onDeleteAllAccountData,
}) => {
  const online = useOnlineStatus();
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (open) {
      setName(authUser?.displayName || defaultName || '');
      setEmail(authUser?.email || defaultEmail || '');
    }
  }, [open, authUser, defaultName, defaultEmail]);

  if (!open) return null;

  const cloudLabel = !online ? 'Sem conexão' : CLOUD_ENABLED ? 'Nuvem ativa' : 'Disponível em breve';

  const authenticate = async (mode: 'google' | 'login' | 'register' | 'reset') => {
    if (!auth || !online || saving) return;
    setSaving(true); setMessage('');
    try {
      if (mode === 'google' && googleAuthProvider) await signInWithPopup(auth, googleAuthProvider);
      else if (mode === 'login') await signInWithEmailAndPassword(auth, email.trim(), password);
      else if (mode === 'register') {
        const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(result.user);
        setMessage('Confira seu e-mail para verificar a conta.');
      } else if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage('Se a conta existir, confira seu e-mail.');
      }
    } catch { setMessage('Não foi possível concluir. Confira os dados e tente novamente.'); }
    finally { setSaving(false); setPassword(''); }
  };

  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSaveLocalProfile(name, email);
      onClose();
    } finally {
      setSaving(false);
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
      className="fixed inset-0 z-50 bg-texto/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Perfil local e backup do Nilo"
    >
      <div className="w-full max-w-md rounded-t-[24px] sm:rounded-[20px] bg-fundo text-texto border border-divisor shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="relative bg-superficie border-b border-borda-sutil text-texto px-5 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar tela de conta"
            className="absolute right-3 top-3 min-w-[44px] min-h-[44px] rounded-full bg-superficie-suave hover:bg-divisor text-petroleo flex items-center justify-center transition-colors"
          >
            <X size={24} />
          </button>

          <div className="flex items-center gap-3.5 pr-12">
            <AvatarPortrait mood="polegar" size={56} alt="Boas-vindas Nilo" className="shrink-0 border-2 border-petroleo" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-acao">
                Nilo Finanças & Investimentos
              </span>
              <h2 className="font-display text-xl font-bold leading-tight mt-0.5 text-petroleo">
                {authUser ? `Olá, ${authUser.displayName}` : 'Entrar no Nilo'}
              </h2>
              <p className="text-xs text-texto-secundario mt-0.5">
                Modo local e offline-first · Nuvem e login Google: {cloudLabel}.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {authUser ? (
            <div className="space-y-3">
              <div className="nilo-cartao p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-petroleo">
                  <CheckCircle2 className="w-4 h-4 text-positivo shrink-0" />
                  <span>Conta Firebase ativa neste aparelho</span>
                </div>
                <p className="text-xs text-texto-secundario break-all">
                  {authUser.email}
                </p>
                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-texto">
                  <span className="inline-flex items-center gap-1 rounded-xl bg-superficie-suave border border-borda-sutil px-2.5 py-1 font-semibold">
                    <Smartphone className="w-3.5 h-3.5 text-acao" />
                    Dados no Aparelho
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-superficie-suave border border-borda-sutil px-2.5 py-1 font-semibold">
                    <Cloud className="w-3.5 h-3.5 text-acao" />
                    Nuvem: {cloudLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-superficie-suave border border-borda-sutil px-2.5 py-1 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-acao" />
                    LGPD Ativo
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie border border-divisor text-xs font-bold text-petroleo flex items-center justify-center gap-2 hover:bg-superficie-suave transition-colors"
                >
                  <Download className="w-4 h-4 text-acao" />
                  Exportar Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOutLocal()}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-petroleo text-superficie text-xs font-bold flex items-center justify-center gap-2 hover:bg-petroleo-medio transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da conta
                </button>
              </div>

              {authError && (
                <div className="rounded-xl bg-superficie border border-negativo px-3 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-negativo">
                  <AvatarPortrait mood="surpreso" size={32} alt="Atenção Nilo" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="pt-2 border-t border-divisor">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="nilo-botao w-full min-h-[44px] px-4 rounded-full bg-superficie border border-negativo text-xs font-bold text-negativo flex items-center justify-center gap-2 hover:bg-superficie-suave transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir meus dados do aparelho (LGPD)
                  </button>
                ) : (
                  <div className="rounded-2xl bg-superficie border border-negativo p-3.5 space-y-2.5">
                    <p className="text-xs font-bold text-negativo">
                      Deseja apagar permanentemente seus lançamentos, metas e carteira salvos neste aparelho?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleDelete()}
                        className="nilo-botao flex-1 min-h-[44px] rounded-full bg-negativo text-superficie text-xs font-bold disabled:opacity-60"
                      >
                        {deleting ? 'Excluindo...' : 'Confirmar exclusão'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="nilo-botao flex-1 min-h-[44px] rounded-full bg-fundo border border-divisor text-xs font-bold text-texto"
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
              <div className="nilo-cartao p-4 space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-acao shrink-0 mt-0.5" />
                  <span>
                    <strong>Modo local offline:</strong> todos os seus gastos, metas, carteira e configurações ficam salvos somente neste aparelho, sem senha.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Cloud className="w-4 h-4 text-acao shrink-0 mt-0.5" />
                  <span>
                    <strong>Sincronização em nuvem e Google:</strong> {cloudLabel}. Use Exportar/Importar JSON para backup entre aparelhos.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-acao shrink-0 mt-0.5" />
                  <span>
                    <strong>Privacidade LGPD:</strong> dados do visitante ficam no dispositivo; contas podem sincronizar quando habilitado.
                  </span>
                </div>
              </div>

              <label className="nilo-cartao flex items-start gap-2.5 px-4 py-3 text-xs cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={lgpdAccepted}
                  onChange={(e) => onAcceptLgpd(e.target.checked)}
                  className="w-5 h-5 mt-0.5 accent-petroleo shrink-0"
                />
                <span className="leading-relaxed">
                  Concordo com o armazenamento local dos meus registros financeiros neste dispositivo conforme a LGPD.
                </span>
              </label>

              {authError && (
                <p className="rounded-xl bg-superficie border border-negativo px-3 py-2 text-xs font-semibold text-negativo">
                  {authError}
                </p>
              )}

              {auth && online && (
                <div className="nilo-cartao p-4 space-y-3">
                  <input type="email" autoComplete="email" aria-label="E-mail da conta" value={email} onChange={e => setEmail(e.target.value)} className="w-full min-h-[44px] px-3 border rounded-xl" placeholder="E-mail" />
                  <input type="password" autoComplete="current-password" aria-label="Senha" value={password} onChange={e => setPassword(e.target.value)} className="w-full min-h-[44px] px-3 border rounded-xl" placeholder="Senha" />
                  {(['login','register','google','reset'] as const).map(mode => (
                    <button key={mode} type="button" disabled={saving || !lgpdAccepted} onClick={() => void authenticate(mode)} className="nilo-botao w-full min-h-[44px] rounded-full border border-divisor text-petroleo">
                      {{login:'Entrar',register:'Criar conta',google:'Entrar com Google',reset:'Recuperar senha'}[mode]}
                    </button>
                  ))}
                </div>
              )}
              {message && <p role="status" className="text-xs">{message}</p>}
              <form
                onSubmit={(e) => void handleLocalSubmit(e)}
                className="nilo-cartao p-4 space-y-2.5"
              >
                <p className="text-xs font-bold text-petroleo">
                  Continuar como visitante (sem conta)
                </p>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Seu nome exibido"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs text-texto"
                />
                <input
                  type="email"
                  placeholder="E-mail para identificação local (opcional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs text-texto"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="nilo-botao w-full min-h-[44px] px-4 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-55 transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  {saving ? 'Salvando...' : 'Continuar offline'}
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie border border-divisor text-xs font-bold text-petroleo flex items-center justify-center gap-2 hover:bg-superficie-suave transition-colors"
                >
                  <Download className="w-4 h-4 text-acao" />
                  Exportar JSON
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie border border-divisor text-xs font-bold text-petroleo hover:bg-superficie-suave transition-colors"
                >
                  Continuar sem perfil
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
