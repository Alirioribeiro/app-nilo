import React from 'react';
import { Calendar, Search } from 'lucide-react';

export interface ChartBarDatum {
  label: string;
  primary: number;
  secondary: number;
}

interface ChartCardProps {
  title: string;
  data: ChartBarDatum[];
  primaryLabel?: string;
  secondaryLabel?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  hideValues?: boolean;
  emptyMessage?: string;
}

function formatAxisTick(value: number): string {
  if (value <= 0) return '0';
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `${m % 1 === 0 ? Math.round(m) : m.toFixed(1).replace('.', ',')}M`;
  }
  if (value >= 1_000) {
    const k = value / 1_000;
    return `${k % 1 === 0 ? Math.round(k) : k.toFixed(1).replace('.', ',')}k`;
  }
  return `${Math.round(value)}`;
}

function computeNiceAxis(rawMax: number): { axisMax: number; ticks: number[] } {
  if (!Number.isFinite(rawMax) || rawMax <= 0) {
    return { axisMax: 3000, ticks: [0, 1000, 2000, 3000] };
  }

  let bestAxisMax = Infinity;
  let bestTicks = [0, 1000, 2000, 3000];

  for (const intervals of [3, 4]) {
    const roughStep = rawMax / intervals;
    const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(1, roughStep))));
    for (const mult of [1, 2, 5, 10]) {
      const step = mult * magnitude;
      if (step <= 0) continue;
      const top = step * intervals;
      if (top >= rawMax && top < bestAxisMax) {
        bestAxisMax = top;
        bestTicks = Array.from({ length: intervals + 1 }, (_, i) => i * step);
        break;
      }
    }
  }

  if (!Number.isFinite(bestAxisMax)) {
    const fallbackStep = Math.ceil(rawMax / 3);
    bestAxisMax = fallbackStep * 3;
    bestTicks = [0, fallbackStep, fallbackStep * 2, bestAxisMax];
  }

  return { axisMax: bestAxisMax, ticks: bestTicks };
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  data,
  primaryLabel = 'Mercado',
  secondaryLabel = 'Aportado',
  onPrimaryAction,
  onSecondaryAction,
  primaryActionLabel = 'Buscar ativos',
  secondaryActionLabel = 'Calendário e lançamentos',
  hideValues = false,
  emptyMessage = 'Adicione registros para visualizar o gráfico.',
}) => {
  const sliced = data.slice(-5);
  const rawMax = Math.max(
    0,
    ...sliced.flatMap((d) => [Math.max(0, d.primary), Math.max(0, d.secondary)])
  );
  const { axisMax, ticks } = computeNiceAxis(rawMax);

  const svgWidth = 320;
  const svgHeight = 165;
  const leftPad = 38;
  const rightPad = 12;
  const topPad = 14;
  const bottomPad = 26;
  const plotWidth = svgWidth - leftPad - rightPad;
  const plotHeight = svgHeight - topPad - bottomPad;
  const baseY = topPad + plotHeight;

  return (
    <div className="bg-superficie-suave rounded-[16px] border border-borda-sutil p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold text-texto truncate">{title}</h2>
          <div className="flex items-center gap-3 mt-1 text-[11px] font-medium text-texto-secundario">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-acao shrink-0" />
              <span>{primaryLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-petroleo shrink-0" />
              <span>{secondaryLabel}</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              aria-label={primaryActionLabel}
              title={primaryActionLabel}
              className="w-11 h-11 rounded-[12px] bg-acao text-white flex items-center justify-center active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-petroleo"
            >
              <Search size={22} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
          {onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              aria-label={secondaryActionLabel}
              title={secondaryActionLabel}
              className="w-11 h-11 rounded-[12px] bg-acao text-white flex items-center justify-center active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-petroleo"
            >
              <Calendar size={22} strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {sliced.length === 0 ? (
        <p className="py-8 text-center text-[12px] text-texto-secundario">{emptyMessage}</p>
      ) : (
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={title}
        >
          {ticks.map((tickValue) => {
            const ratio = axisMax > 0 ? tickValue / axisMax : 0;
            const y = baseY - plotHeight * ratio;
            const isZero = tickValue === 0;
            return (
              <g key={tickValue}>
                {!isZero && (
                  <line
                    x1={leftPad}
                    y1={y}
                    x2={svgWidth - rightPad}
                    y2={y}
                    stroke="var(--color-divider)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                )}
                <text
                  x={leftPad - 6}
                  y={y + 3}
                  textAnchor="end"
                  fill="var(--color-muted)"
                  fontSize="11"
                  fontFamily="var(--font-sans)"
                >
                  {hideValues ? (isZero ? '0' : '••') : formatAxisTick(tickValue)}
                </text>
              </g>
            );
          })}

          <line
            x1={leftPad}
            y1={baseY}
            x2={svgWidth - rightPad}
            y2={baseY}
            stroke="var(--color-text)"
            strokeOpacity="0.45"
            strokeWidth="1"
          />

          {sliced.map((item, idx) => {
            const slotWidth = plotWidth / sliced.length;
            const centerX = leftPad + slotWidth * idx + slotWidth / 2;
            const primaryVal = Math.max(0, item.primary);
            const secondaryVal = Math.max(0, item.secondary);
            const primaryHeight =
              primaryVal > 0 ? Math.max(4, (primaryVal / axisMax) * plotHeight) : 0;
            const secondaryHeight =
              secondaryVal > 0 ? Math.max(4, (secondaryVal / axisMax) * plotHeight) : 0;

            return (
              <g key={`${item.label}-${idx}`}>
                {primaryHeight > 0 && (
                  <rect
                    x={centerX - 10}
                    y={baseY - primaryHeight}
                    width={8}
                    height={primaryHeight}
                    rx={4}
                    fill="var(--color-accent)"
                  />
                )}
                {secondaryHeight > 0 && (
                  <rect
                    x={centerX + 2}
                    y={baseY - secondaryHeight}
                    width={8}
                    height={secondaryHeight}
                    rx={4}
                    fill="var(--color-accent-2)"
                  />
                )}
                <text
                  x={centerX}
                  y={baseY + 17}
                  textAnchor="middle"
                  fill="var(--color-muted)"
                  fontSize="11"
                  fontFamily="var(--font-sans)"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};
