import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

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
