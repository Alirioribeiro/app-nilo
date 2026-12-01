import React from 'react';
import { type LucideIcon } from 'lucide-react';

interface SummaryRingProps {
  progress: number;
  icon: LucideIcon | React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  tone?: 'header' | 'card';
  size?: number;
}

export const SummaryRing: React.FC<SummaryRingProps> = ({
  progress,
  icon: Icon,
  label,
  tone = 'header',
  size = 82,
}) => {
  const strokeWidth = 6;
  const clamped = Math.max(0, Math.min(100, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const isHeader = tone === 'header';

  return (
    <div className="flex flex-col items-center justify-center shrink-0">
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className={isHeader ? 'text-white/30' : 'text-divisor'}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-petroleo)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>

        <span
          className={`absolute inset-0 flex items-center justify-center ${
            isHeader ? 'text-white' : 'text-texto'
          }`}
          aria-hidden="true"
        >
          <Icon size={24} className="stroke-[1.9]" />
        </span>
      </div>

      <p
        className={`mt-2 text-[12px] font-medium text-center leading-tight max-w-[96px] ${
          isHeader ? 'text-white' : 'text-texto'
        }`}
      >
        {label}
      </p>
    </div>
  );
};
