import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'neutral' | 'destructive';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'neutral',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDestructive = variant === 'destructive';

  return (
    <div
      className="fixed inset-0 z-50 bg-texto/45 flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nilo-dialog-title"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="w-full max-w-md rounded-[16px] bg-superficie text-texto border border-borda-sutil shadow-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {isDestructive && (
              <span className="w-10 h-10 rounded-full bg-superficie-suave border border-negativo text-negativo flex items-center justify-center shrink-0">
                <AlertTriangle size={20} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h2
                id="nilo-dialog-title"
                className="font-display text-[17px] font-bold text-texto leading-snug"
              >
                {title}
              </h2>
              {description && (
                <p className="text-[13px] text-texto-secundario mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Fechar janela"
            className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-full hover:bg-fundo text-texto-secundario flex items-center justify-center shrink-0"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {children && <div className="text-[13px] text-texto">{children}</div>}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="nilo-botao min-h-[44px] px-4 rounded-full bg-superficie-suave border border-borda-sutil text-texto text-[13px] font-semibold hover:bg-divisor disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`nilo-botao min-h-[44px] px-5 rounded-full text-superficie text-[13px] font-bold disabled:opacity-60 ${
              isDestructive
                ? 'bg-negativo hover:opacity-90'
                : 'bg-petroleo hover:bg-petroleo-medio'
            }`}
          >
            {loading ? 'Processando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
