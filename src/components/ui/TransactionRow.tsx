import React from 'react';

interface TransactionRowProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  iconTone?: 'accent' | 'accent-2';
  title: string;
  subtitle: string;
  category: string;
  amount: string;
  amountTone?: 'positive' | 'negative' | 'neutral';
  onClick?: () => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  icon: Icon,
  iconTone = 'accent-2',
  title,
  subtitle,
  category,
  amount,
  amountTone = 'neutral',
  onClick,
}) => {
  const iconBgClass =
    iconTone === 'accent'
      ? 'bg-superficie-suave text-petroleo border border-borda-sutil'
      : 'bg-petroleo text-superficie';
  const amountColorClass =
    amountTone === 'positive'
      ? 'text-positivo'
      : amountTone === 'negative'
      ? 'text-negativo'
      : 'text-texto';

  const rowInner = (
    <div className="flex items-center gap-3 w-full py-1.5 min-h-[44px]">
      <div
        className={`w-11 h-11 rounded-[16px] ${iconBgClass} flex items-center justify-center shrink-0`}
      >
        <Icon size={24} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-texto truncate leading-tight">
          {title}
        </p>
        <p className="text-[11px] font-semibold text-acao truncate mt-0.5 leading-tight">
          {subtitle}
        </p>
        <p className="text-[11px] font-normal text-texto-secundario truncate mt-0.5 leading-tight">
          {category}
        </p>
      </div>

      <div className="shrink-0 text-right nilo-numero pl-1">
        <span className={`text-[14px] font-semibold whitespace-nowrap ${amountColorClass}`}>
          {amount}
        </span>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="nilo-botao w-full text-left rounded-[16px] px-1.5 hover:bg-fundo transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
      >
        {rowInner}
      </button>
    );
  }

  return <div className="px-1.5">{rowInner}</div>;
};
