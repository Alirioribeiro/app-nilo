import React, { useEffect, useState } from 'react';

interface AssetLogoProps {
  ticker: string;
  name?: string;
  logoUrl?: string;
  size?: number;
  className?: string;
}

const LOGO_CACHE_KEY = 'nilo_asset_logo_cache_v1';
const memoryCache = new Map<string, boolean>();

function getCachedStatus(url: string): boolean | null {
  if (memoryCache.has(url)) return memoryCache.get(url)!;
  try {
    const raw = localStorage.getItem(LOGO_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed[url] === 'boolean') {
        memoryCache.set(url, parsed[url]);
        return parsed[url];
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function setCachedStatus(url: string, ok: boolean) {
  memoryCache.set(url, ok);
  try {
    const raw = localStorage.getItem(LOGO_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[url] = ok;
    localStorage.setItem(LOGO_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage errors
  }
}

// Paleta estrita Petroleum Gold acessível para iniciais de tickers
const FALLBACK_COLORS = [
  '#03454F', // petróleo
  '#007E89', // ação
  '#0E5A60', // petróleo intermediário
  '#1F8A70', // positivo
  '#5E7F82', // texto secundário
  '#7D5E13', // dourado acessível
];

function getTickerBgColor(ticker: string): string {
  let hash = 0;
  for (let i = 0; i < ticker.length; i++) {
    hash = (hash << 5) - hash + ticker.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % FALLBACK_COLORS.length;
  return FALLBACK_COLORS[index];
}

export const AssetLogo: React.FC<AssetLogoProps> = ({
  ticker,
  name,
  logoUrl,
  size = 44,
  className = '',
}) => {
  const cleanTicker = ticker.trim().toUpperCase();
  const initials = cleanTicker.slice(0, 2);

  const targetUrl = logoUrl?.trim() || null;
  const [imgError, setImgError] = useState(() => {
    if (!targetUrl) return true;
    const cached = getCachedStatus(targetUrl);
    return cached === false;
  });

  useEffect(() => {
    if (targetUrl) {
      const cached = getCachedStatus(targetUrl);
      setImgError(cached === false);
    } else {
      setImgError(true);
    }
  }, [targetUrl]);

  const bgColor = getTickerBgColor(cleanTicker);

  if (targetUrl && !imgError) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-full overflow-hidden bg-superficie-suave border border-borda-sutil shrink-0 flex items-center justify-center ${className}`}
        title={`${cleanTicker} — ${name || cleanTicker}`}
      >
        <img
          src={targetUrl}
          alt={cleanTicker}
          loading="lazy"
          className="w-full h-full object-cover rounded-full"
          onError={() => {
            setCachedStatus(targetUrl, false);
            setImgError(true);
          }}
          onLoad={() => {
            setCachedStatus(targetUrl, true);
          }}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: bgColor,
      }}
      className={`rounded-full shrink-0 flex items-center justify-center text-superficie font-bold select-none ${className}`}
      title={`${cleanTicker} — ${name || cleanTicker}`}
    >
      <span
        style={{ fontSize: Math.max(11, Math.round(size * 0.38)) }}
        className="tracking-tight leading-none"
      >
        {initials}
      </span>
    </div>
  );
};
