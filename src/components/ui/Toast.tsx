import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'loading';

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  duration: number;
}

interface ToastContextValue {
  show: (type: ToastType, title: string, description?: string, options?: ToastOptions) => string;
  success: (title: string, description?: string, options?: ToastOptions) => string;
  error: (title: string, description?: string, options?: ToastOptions) => string;
  info: (title: string, description?: string, options?: ToastOptions) => string;
  loading: (title: string, description?: string) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const clearTimer = (id: string) => {
    const existing = timersRef.current.get(id);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      timersRef.current.delete(id);
    }
  };

  const dismiss = useCallback((id: string) => {
    clearTimer(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (type: ToastType, title: string, description?: string, options?: ToastOptions) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const hasAction = Boolean(options?.actionLabel && options?.onAction);
      const duration =
        options?.duration ??
        (type === 'loading' ? Number.POSITIVE_INFINITY : hasAction ? 10000 : 3500);

      const item: ToastItem = {
        id,
        type,
        title,
        description,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
        duration,
      };

      setToasts((prev) => [...prev.slice(-2), item]);

      if (Number.isFinite(duration)) {
        const timer = window.setTimeout(() => {
          dismiss(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timerId) => window.clearTimeout(timerId));
      map.clear();
    };
  }, []);

  const success = useCallback(
    (title: string, description?: string, options?: ToastOptions) =>
      show('success', title, description, options),
    [show]
  );

  const error = useCallback(
    (title: string, description?: string, options?: ToastOptions) =>
      show('error', title, description, options),
    [show]
  );

  const info = useCallback(
    (title: string, description?: string, options?: ToastOptions) =>
      show('info', title, description, options),
    [show]
  );

  const loading = useCallback(
    (title: string, description?: string) => show('loading', title, description),
    [show]
  );

  return (
    <ToastContext.Provider value={{ show, success, error, info, loading, dismiss }}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed z-50 left-4 right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-auto md:top-[76px] md:left-auto md:right-6 flex flex-col gap-2 items-center md:items-end"
      >
        {toasts.map((t) => {
          const isError = t.type === 'error';
          const isSuccess = t.type === 'success';
          const isLoading = t.type === 'loading';
          const iconBg = isError
            ? 'bg-negativo text-superficie'
            : isSuccess
            ? 'bg-positivo text-superficie'
            : 'bg-petroleo text-superficie';

          return (
            <div
              key={t.id}
              role={isError ? 'alert' : 'status'}
              onClick={() => dismiss(t.id)}
              className="pointer-events-auto w-full max-w-[420px] min-h-[56px] rounded-[16px] bg-superficie text-texto border border-borda-sutil shadow-[0_8px_24px_rgba(3,69,79,0.14)] px-3.5 py-2.5 flex items-center gap-3 cursor-pointer transition-all"
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}
              >
                {isLoading ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                ) : isError ? (
                  <AlertCircle size={18} aria-hidden="true" />
                ) : isSuccess ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <Info size={18} aria-hidden="true" />
                )}
              </span>

              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-texto leading-snug">{t.title}</p>
                {t.description && (
                  <p className="text-[12px] text-texto-secundario leading-snug mt-0.5 line-clamp-2">
                    {t.description}
                  </p>
                )}
              </div>

              {t.actionLabel && t.onAction && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const fn = t.onAction;
                    dismiss(t.id);
                    fn?.();
                  }}
                  className="nilo-botao min-h-[44px] px-3 rounded-xl bg-superficie-suave hover:bg-divisor text-petroleo text-[12px] font-bold shrink-0"
                >
                  {t.actionLabel}
                </button>
              )}

              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={(e) => {
                  e.stopPropagation();
                  dismiss(t.id);
                }}
                className="min-w-[36px] min-h-[36px] rounded-full text-texto-secundario hover:bg-fundo flex items-center justify-center shrink-0"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      show: () => '',
      success: () => '',
      error: () => '',
      info: () => '',
      loading: () => '',
      dismiss: () => {},
    };
  }
  return ctx;
}
