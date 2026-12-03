import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Download,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import { CLOUD_ENABLED } from '../services/cloud';
import { AvatarPortrait } from './AvatarPortrait';
import { useOnlineStatus } from './PWAInstallButton';
import { Dialog } from './ui/Dialog';
import { useToast } from './ui/Toast';

interface AuthScreenProps {
  open: boolean;
  onClose: () => void;
  authUser: {
    uid: string;
    email: string;
    displayName: string;
    provider?: 'email' | 'google' | 'demo';
    emailVerified?: boolean;
  } | null;
  authError: string;
  syncStatusMessage?: string;
  hasSyncConflict?: boolean;
  lgpdAccepted: boolean;
  defaultName?: string;
  defaultEmail?: string;
  onAcceptLgpd: (accepted: boolean) => void;
  onGoogleLogin?: () => Promise<void>;
  onEmailLogin?: (email: string, password: string) => Promise<void>;
  onEmailSignUp?: (name: string, email: string, password: string) => Promise<void>;
  onResetPassword?: (email: string) => Promise<void>;
  onResendVerification?: () => Promise<void>;
  onSyncNow?: () => Promise<void>;
  onRestoreCloudVersion?: () => Promise<void>;
  onKeepLocalOnConflict?: () => Promise<void>;
  onSaveLocalProfile: (name: string, email?: string) => Promise<void>;
  onSignOutLocal: () => Promise<void>;
  onExportBackup: () => void;
  onDeleteAllAccountData: () => Promise<boolean>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  open,
  onClose,
  authUser,
  authError,
  syncStatusMessage = '',
  hasSyncConflict = false,
  lgpdAccepted,
  defaultName = '',
  defaultEmail = '',
  onAcceptLgpd,
  onGoogleLogin,
  onEmailLogin,
  onEmailSignUp,
  onResetPassword,
  onResendVerification,
  onSyncNow,
  onRestoreCloudVersion,
  onKeepLocalOnConflict,
  onSaveLocalProfile,
  onSignOutLocal,
  onExportBackup,
  onDeleteAllAccountData,
}) => {
  const online = useOnlineStatus();
  const toast = useToast();
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (open) {
      setName(authUser?.displayName || defaultName || '');
      setEmail(authUser?.email || defaultEmail || '');
      setPassword('');
      setLocalError('');
    }
  }, [open, authUser, defaultName, defaultEmail]);

  if (!open) return null;

  const isRealFirebaseUser = Boolean(
    authUser && authUser.provider && authUser.provider !== 'demo'
  );
  const cloudLabel = !online
    ? 'Sem conexão'
    : CLOUD_ENABLED && isFirebaseConfigured
    ? 'Nuvem ativa'
    : 'Modo local';

  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSaveLocalProfile(name, email);
      toast.success('Perfil local salvo.');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleFirebaseEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setLocalError('');
    if (!lgpdAccepted && authMode === 'signup') {
      setLocalError('Aceite o termo LGPD antes de criar sua conta.');
      return;
    }
    setSaving(true);
    try {
      if (authMode === 'login' && onEmailLogin) {
        await onEmailLogin(email, password);
        toast.success('Sessão iniciada com sucesso.');
        onClose();
      } else if (authMode === 'signup' && onEmailSignUp) {
        await onEmailSignUp(name, email, password);
        toast.success('Conta criada.', 'Verifique sua caixa de e-mail para confirmar.');
        onClose();
      } else if (authMode === 'reset' && onResetPassword) {
        await onResetPassword(email);
        toast.success('E-mail de recuperação enviado.');
        setAuthMode('login');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setSaving(false);
    }
  };

  const handleGoogleClick = async () => {
    if (saving || !onGoogleLogin) return;
    setLocalError('');
    setSaving(true);
    try {
      await onGoogleLogin();
      toast.success('Conectado com sua conta Google.');
      onClose();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Erro ao entrar com Google.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      const ok = await onDeleteAllAccountData();
      setConfirmDelete(false);
      if (ok) {
        toast.info('Dados excluídos com confirmação.');
        onClose();
      } else {
        toast.error('Exclusão não confirmada.', 'Dados e sessão preservados.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleRestore = async () => {
    if (restoring || !onRestoreCloudVersion) return;
    setRestoring(true);
    try {
      await onRestoreCloudVersion();
      setConfirmRestore(false);
      toast.success('Versão da nuvem restaurada.');
    } catch {
      toast.error('Falha ao restaurar.', 'Dados locais preservados.');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-texto/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Conta, sincronização e LGPD do Nilo"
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
            <AvatarPortrait
              mood="polegar"
              size={56}
              alt="Boas-vindas Nilo"
              className="shrink-0 border-2 border-petroleo"
            />
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-acao">
                Nilo Finanças & Investimentos
              </span>
              <h2 className="font-display text-xl font-bold leading-tight mt-0.5 text-petroleo truncate">
                {authUser ? `Olá, ${authUser.displayName}` : 'Conta e Sincronização'}
              </h2>
              <p className="text-xs text-texto-secundario mt-0.5">
                {isRealFirebaseUser
                  ? `Conta sincronizada (${authUser?.provider === 'google' ? 'Google' : 'E-mail'}) · ${cloudLabel}`
                  : `Modo offline-first · ${cloudLabel}`}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {authUser && (
            <label className="nilo-cartao flex items-start gap-2.5 px-4 py-3 text-xs cursor-pointer min-h-[44px]">
              <input type="checkbox" checked={lgpdAccepted} onChange={(e) => onAcceptLgpd(e.target.checked)} className="w-5 h-5 mt-0.5 accent-petroleo shrink-0" />
              <span>Concordo com o armazenamento dos meus registros financeiros conforme a Política de Privacidade do Nilo.</span>
            </label>
          )}
          {authUser ? (
            <div className="space-y-3">
              <div className="nilo-cartao p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-petroleo">
                  <CheckCircle2 className="w-4 h-4 text-positivo shrink-0" />
                  <span>
                    {isRealFirebaseUser
                      ? 'Sessão autenticada na nuvem'
                      : 'Perfil local ativo neste aparelho'}
                  </span>
                </div>
                <p className="text-xs text-texto-secundario break-all">{authUser.email}</p>

                {syncStatusMessage && (
                  <p role="status" className="text-xs font-semibold text-acao">
                    {syncStatusMessage}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-texto">
                  <span className="inline-flex items-center gap-1 rounded-xl bg-superficie-suave border border-borda-sutil px-2.5 py-1 font-semibold">
                    <Smartphone className="w-3.5 h-3.5 text-acao" />
                    IndexedDB Offline
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-superficie-suave border border-borda-sutil px-2.5 py-1 font-semibold">
                    <Cloud className="w-3.5 h-3.5 text-acao" />
                    {cloudLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-superficie-suave border border-borda-sutil px-2.5 py-1 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-acao" />
                    {lgpdAccepted ? 'Aceite registrado' : 'Aceite pendente'}
                  </span>
                </div>

                {isRealFirebaseUser &&
                  authUser.provider === 'email' &&
                  authUser.emailVerified === false &&
                  onResendVerification && (
                    <div className="mt-2 rounded-xl bg-superficie-suave border border-dourado p-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-texto font-semibold">
                        E-mail ainda não verificado.
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await onResendVerification();
                            toast.success('Link de verificação reenviado.');
                          } catch {
                            toast.error('Não foi possível reenviar agora.');
                          }
                        }}
                        className="nilo-botao min-h-[36px] px-3 rounded-full bg-petroleo text-superficie text-[11px] font-bold shrink-0"
                      >
                        Reenviar
                      </button>
                    </div>
                  )}
              </div>

              {hasSyncConflict && isRealFirebaseUser && (
                <div className="rounded-[16px] bg-superficie border border-negativo p-4 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-negativo font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Conflito de versão entre este dispositivo e a nuvem. Seus dados locais foram preservados.
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {onRestoreCloudVersion && (
                      <button
                        type="button"
                        onClick={() => setConfirmRestore(true)}
                        className="nilo-botao min-h-[44px] px-3 rounded-full bg-petroleo text-superficie text-xs font-bold"
                      >
                        Restaurar versão da nuvem
                      </button>
                    )}
                    {onKeepLocalOnConflict && (
                      <button
                        type="button"
                        onClick={() => void onKeepLocalOnConflict()}
                        className="nilo-botao min-h-[44px] px-3 rounded-full bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-bold"
                      >
                        Enviar versão local
                      </button>
                    )}
                  </div>
                </div>
              )}

              {isRealFirebaseUser && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {onSyncNow && (
                    <button
                      type="button"
                      disabled={!online}
                      onClick={async () => {
                        await onSyncNow();
                        toast.info('Sincronização verificada.');
                      }}
                      className="nilo-botao min-h-[44px] px-4 rounded-full bg-acao text-superficie text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-55"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Sincronizar agora
                    </button>
                  )}
                  {onRestoreCloudVersion && (
                    <button
                      type="button"
                      disabled={!online}
                      onClick={() => setConfirmRestore(true)}
                      className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie border border-divisor text-xs font-bold text-petroleo flex items-center justify-center gap-2 hover:bg-superficie-suave disabled:opacity-55"
                    >
                      <Cloud className="w-4 h-4 text-acao" />
                      Restaurar versão da nuvem
                    </button>
                  )}
                </div>
              )}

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
                  onClick={async () => {
                    await onSignOutLocal();
                    toast.info('Sessão encerrada.');
                  }}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-petroleo text-superficie text-xs font-bold flex items-center justify-center gap-2 hover:bg-petroleo-medio transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  {isRealFirebaseUser ? 'Sair da conta' : 'Alternar Perfil Local'}
                </button>
              </div>

              {(authError || localError) && (
                <div className="rounded-xl bg-superficie border border-negativo px-3 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-negativo">
                  <AvatarPortrait mood="surpreso" size={32} alt="Atenção Nilo" />
                  <span>{localError || authError}</span>
                </div>
              )}

              <div className="pt-2 border-t border-divisor">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="nilo-botao w-full min-h-[44px] px-4 rounded-full bg-superficie border border-negativo text-xs font-bold text-negativo flex items-center justify-center gap-2 hover:bg-superficie-suave transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  {isRealFirebaseUser
                    ? 'Excluir meus dados da nuvem e aparelho (LGPD)'
                    : 'Excluir meus dados do aparelho (LGPD)'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {isFirebaseConfigured && CLOUD_ENABLED && onGoogleLogin && (
                <div className="nilo-cartao p-4 space-y-3">
                  <p className="text-xs font-bold text-petroleo">
                    Entrar na nuvem (site e Android sincronizados)
                  </p>
                  <button
                    type="button"
                    disabled={!online || saving}
                    onClick={() => void handleGoogleClick()}
                    className="nilo-botao w-full min-h-[44px] px-4 rounded-full bg-petroleo hover:bg-petroleo-medio text-superficie text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-55 transition-colors"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Entrar com Google</span>
                  </button>

                  <div className="flex items-center gap-1 p-1 rounded-full bg-fundo border border-divisor">
                    {(
                      [
                        ['login', 'Entrar'],
                        ['signup', 'Criar conta'],
                        ['reset', 'Recuperar senha'],
                      ] as const
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setAuthMode(mode);
                          setLocalError('');
                        }}
                        className={`flex-1 min-h-[36px] rounded-full text-[11px] font-bold transition-colors ${
                          authMode === mode
                            ? 'bg-petroleo text-superficie'
                            : 'text-texto-secundario hover:text-petroleo'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => void handleFirebaseEmailSubmit(e)}
                    className="space-y-2.5"
                  >
                    {authMode === 'signup' && (
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        placeholder="Seu nome completo"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs text-texto"
                      />
                    )}
                    <input
                      type="email"
                      required
                      placeholder="Seu e-mail"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs text-texto"
                    />
                    {authMode !== 'reset' && (
                      <input
                        type="password"
                        required
                        minLength={6}
                        placeholder="Senha (mínimo 6 caracteres)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-fundo border border-divisor text-xs text-texto"
                      />
                    )}
                    <button
                      type="submit"
                      disabled={!online || saving}
                      className="nilo-botao w-full min-h-[44px] px-4 rounded-full bg-acao hover:bg-petroleo text-superficie text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-55 transition-colors"
                    >
                      {authMode === 'signup' ? (
                        <UserPlus className="w-4 h-4" />
                      ) : authMode === 'reset' ? (
                        <KeyRound className="w-4 h-4" />
                      ) : (
                        <Mail className="w-4 h-4" />
                      )}
                      <span>
                        {saving
                          ? 'Processando...'
                          : authMode === 'signup'
                          ? 'Criar conta com e-mail'
                          : authMode === 'reset'
                          ? 'Enviar link de recuperação'
                          : 'Entrar com e-mail e senha'}
                      </span>
                    </button>
                  </form>
                </div>
              )}

              <div className="nilo-cartao p-4 space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-acao shrink-0 mt-0.5" />
                  <span>
                    <strong>Modo visitante offline-first:</strong> todos os seus gastos, metas e carteira ficam salvos no dispositivo (IndexedDB + backup JSON).
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-acao shrink-0 mt-0.5" />
                  <span>
                    <strong>Privacidade LGPD:</strong> nenhum dado financeiro sai do aparelho sem sua conta autenticada ou exportação manual.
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
                  Concordo com o armazenamento dos meus registros financeiros conforme a LGPD e Política de Privacidade do Nilo.
                </span>
              </label>

              {(authError || localError) && (
                <p className="rounded-xl bg-superficie border border-negativo px-3 py-2 text-xs font-semibold text-negativo">
                  {localError || authError}
                </p>
              )}

              {!isFirebaseConfigured && (
                <form
                  onSubmit={(e) => void handleLocalSubmit(e)}
                  className="nilo-cartao p-4 space-y-2.5"
                >
                  <p className="text-xs font-bold text-petroleo">
                    Identificação do perfil local (sem senha)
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
                    {saving ? 'Salvando...' : 'Ativar Perfil Local'}
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie border border-divisor text-xs font-bold text-petroleo flex items-center justify-center gap-2 hover:bg-superficie-suave transition-colors"
                >
                  <Download className="w-4 h-4 text-acao" />
                  Exportar backup local
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie border border-divisor text-xs font-bold text-petroleo hover:bg-superficie-suave transition-colors"
                >
                  Continuar sem login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={confirmRestore}
        onCancel={() => !restoring && setConfirmRestore(false)}
        onConfirm={() => void handleRestore()}
        loading={restoring}
        title="Restaurar versão da nuvem?"
        description="Substituir alterações locais deste dispositivo pela última versão salva na nuvem? Recomendamos exportar um backup antes."
        confirmLabel={restoring ? 'Restaurando...' : 'Confirmar restauração'}
      />

      <Dialog
        open={confirmDelete}
        onCancel={() => !deleting && setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
        loading={deleting}
        title="Excluir dados permanentemente?"
        description={
          isRealFirebaseUser
            ? 'Deseja apagar permanentemente sua conta e seus registros financeiros da nuvem e deste aparelho?'
            : 'Deseja apagar permanentemente seus lançamentos, metas e carteira salvos neste aparelho?'
        }
        confirmLabel={deleting ? 'Excluindo...' : 'Confirmar exclusão'}
        variant="destructive"
      />
    </div>
  );
};
