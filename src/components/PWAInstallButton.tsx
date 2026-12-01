import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Smartphone, WifiOff } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return online;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as { standalone?: boolean }).standalone === true
    );
  });
  const [isIOS] = useState(() => {
    if (typeof window === 'undefined') return false;
    return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
  });

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
    return choice.outcome === 'accepted';
  };

  return {
    canPromptInstall: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    promptInstall,
  };
}

export const OfflineBanner: React.FC = () => {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div className="bg-petroleo text-superficie border-b border-dourado text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2 z-50">
      <WifiOff className="w-4 h-4 shrink-0 text-dourado" />
      <span>Modo offline ativo — dados e últimas cotações disponíveis localmente.</span>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { canPromptInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (canPromptInstall) {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        className={
          compact
            ? 'nilo-botao min-h-[44px] px-3.5 rounded-xl bg-petroleo text-superficie text-xs font-semibold flex items-center gap-1.5 hover:bg-petroleo-medio whitespace-nowrap'
            : 'nilo-botao min-h-[44px] px-4 py-2 rounded-xl bg-petroleo text-superficie text-xs font-semibold flex items-center gap-1.5 hover:bg-petroleo-medio whitespace-nowrap'
        }
        aria-label="Instalar aplicativo Nilo"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="nilo-botao min-h-[44px] px-3.5 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Instalar</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-texto/55 p-4">
            <div className="w-full max-w-sm rounded-[16px] bg-superficie text-texto p-5 shadow-2xl border border-divisor space-y-3">
              <h3 className="font-display text-base font-bold">
                Instalar Nilo no iPhone / iPad
              </h3>
              <p className="text-xs text-texto-secundario leading-relaxed">
                1. Toque no botão <strong>Compartilhar</strong> na barra inferior do Safari.
                <br />
                2. Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="nilo-botao w-full min-h-[44px] rounded-xl bg-petroleo text-superficie text-xs font-bold"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const PWAInstallCard: React.FC = () => {
  const { canPromptInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [tipOpen, setTipOpen] = useState(false);

  return (
    <div className="nilo-cartao p-5 space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-superficie-suave border border-borda-sutil text-petroleo flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-texto">
            Aplicativo e Modo Offline
          </h2>
          <p className="text-xs text-texto-secundario mt-0.5">
            Instale o Nilo na tela inicial do aparelho e utilize lançamentos, carteira e calculadoras mesmo sem internet.
          </p>
        </div>
      </div>

      {isInstalled ? (
        <div className="flex items-center gap-2 text-xs font-bold text-positivo">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Aplicativo Nilo instalado e pronto para uso offline.</span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canPromptInstall ? (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="nilo-botao min-h-[44px] px-4 py-2 rounded-xl bg-petroleo text-superficie text-xs font-semibold flex items-center gap-1.5 hover:bg-petroleo-medio"
            >
              <Download className="w-4 h-4" />
              Instalar Nilo no aparelho
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTipOpen((v) => !v)}
              className="nilo-botao min-h-[44px] px-4 py-2 rounded-xl bg-petroleo text-superficie text-xs font-semibold flex items-center gap-1.5 hover:bg-petroleo-medio"
            >
              <Download className="w-4 h-4" />
              Como instalar no {isIOS ? 'iPhone/iPad' : 'Android'}
            </button>
          )}
        </div>
      )}

      {(tipOpen || !canPromptInstall) && !isInstalled && (
        <div className="rounded-xl bg-fundo border border-divisor p-3 text-[11px] text-texto space-y-1">
          <p>
            <strong>No Chrome Android:</strong> toque no menu (⋮) e escolha{' '}
            <strong>&quot;Instalar aplicativo&quot;</strong> ou{' '}
            <strong>&quot;Adicionar à tela inicial&quot;</strong>.
          </p>
          <p className="text-texto-secundario">
            <strong>Uso Offline:</strong> após abrir o aplicativo uma vez, suas telas, lançamentos, carteira e últimas cotações permanecem disponíveis mesmo sem internet.
          </p>
        </div>
      )}
    </div>
  );
};
