import React from 'react';
import { type LucideIcon } from 'lucide-react';

interface StatBlockProps {
  icon: LucideIcon | React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: string;
  tone?: 'header' | 'card';
  valueTone?: 'default' | 'positive' | 'negative';
  onClick?: () => void;
}

export const StatBlock: React.FC<StatBlockProps> = ({
  icon: Icon,
  label,
  value,
  tone = 'header',
  valueTone = 'default',
  onClick,
}) => {
  const isHeader = tone === 'header';

  const labelColor = isHeader ? 'text-white/85' : 'text-texto-secundario';
  const iconColor = isHeader ? 'text-white' : 'text-texto';
  const valueColor = isHeader
    ? 'text-white'
    : valueTone === 'positive'
    ? 'text-positivo'
    : valueTone === 'negative'
    ? 'text-negativo'
    : 'text-texto';

  const content = (
    <div className="flex items-center gap-3 min-w-0">
      <span className={`shrink-0 ${iconColor}`} aria-hidden="true">
        <Icon size={24} className="stroke-[1.9]" />
      </span>
      <div className="min-w-0">
        <p className={`text-[11px] font-medium truncate ${labelColor}`}>{label}</p>
        <p className={`text-[22px] font-bold nilo-numero leading-tight truncate ${valueColor}`}>
          {value}
        </p>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full min-h-[44px] text-left rounded-xl hover:opacity-85 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acao"
      >
        {content}
      </button>
    );
  }

  return content;
};
