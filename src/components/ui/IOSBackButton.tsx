import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface IOSBackButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

/**
 * Botão voltar circular de 44px conforme design system Petroleum Gold.
 */
export const IOSBackButton: React.FC<IOSBackButtonProps> = ({
  onClick,
  label = 'Voltar',
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-superficie border border-borda-sutil text-petroleo flex items-center justify-center hover:bg-superficie-suave active:scale-[0.97] transition-all duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao ${className}`}
    >
      <ChevronLeft size={24} className="-ml-0.5" />
    </button>
  );
};
