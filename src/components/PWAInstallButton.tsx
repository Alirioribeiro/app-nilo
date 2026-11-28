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
    <div className="bg-amber-600 text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2 z-50">
      <WifiOff className="w-4 h-4 shrink-0" />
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
            ? 'min-h-[48px] sm:min-h-[36px] px-3 rounded-xl bg-[#00D2D6] text-[#02343D] text-xs font-extrabold flex items-center gap-1.5 shadow-sm hover:bg-[#33E0E4] active:scale-95 transition-all whitespace-nowrap'
            : 'min-h-[48px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-[#007E89] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:bg-[#006972] active:scale-95 transition-all whitespace-nowrap'
        }
        aria-label="Instalar aplicativo Nilo"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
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
          className="min-h-[48px] sm:min-h-[36px] px-3 rounded-xl bg-white/15 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Instalar</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#05363F] text-[#043840] dark:text-white p-5 shadow-2xl border border-[#DCEEEF] dark:border-[#0E4A54] space-y-3">
              <h3 className="font-display text-base font-extrabold">Instalar Nilo no iPhone / iPad</h3>
              <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] leading-relaxed">
                1. Toque no botão <strong>Compartilhar</strong> na barra inferior do Safari.<br />
                2. Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[48px] rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-bold"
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
    <div className="rounded-[20px] bg-white dark:bg-[#05363F] border border-[#DCEEEF] dark:border-[#0E4A54] p-5 space-y-3 shadow-[0_2px_10px_rgba(3,61,70,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#D2F5F7] dark:bg-[#084A56] text-[#007E89] dark:text-[#00D2D6] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#043840] dark:text-white">
              Aplicativo Android e Modo Offline
            </h2>
            <p className="text-xs text-[#4E6F75] dark:text-[#9AC9CE] mt-0.5">
              Instale o Nilo na tela inicial do Android como app em tela cheia e utilize lançamentos, carteira e calculadoras mesmo sem internet.
            </p>
          </div>
        </div>
      </div>

      {isInstalled ? (
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>Aplicativo Nilo instalado e pronto para uso offline.</span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canPromptInstall ? (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Download className="w-4 h-4" />
              Instalar Nilo no Android
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTipOpen((v) => !v)}
              className="min-h-[48px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-[#033D46] dark:bg-[#00B8BD] text-white dark:text-[#022A31] text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-transform"
            >
              <Download className="w-4 h-4" />
              Como instalar no {isIOS ? 'iPhone/iPad' : 'Android'}
            </button>
          )}
        </div>
      )}

      {(tipOpen || !canPromptInstall) && !isInstalled && (
        <div className="rounded-xl bg-[#F4FAFA] dark:bg-[#032930] border border-[#DCEEEF] dark:border-[#0E4A54] p-3 text-[11px] text-[#043840] dark:text-[#E4F5F6] space-y-1">
          <p>
            <strong>No Chrome Android:</strong> toque no menu (⋮) e escolha <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
          </p>
          <p className="text-[#4E6F75] dark:text-[#9AC9CE]">
            <strong>Uso Offline:</strong> após abrir o aplicativo uma vez, suas telas, lançamentos, carteira e últimas cotações permanecem disponíveis mesmo sem internet.
          </p>
        </div>
      )}
    </div>
  );
};
