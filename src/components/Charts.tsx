import React from 'react';
import { formatBRL, formatNumber } from '../utils/finance';

const TURQUOISE_SLICE_COLORS = [
  '#00B8BD',
  '#007E89',
  '#03454F',
  '#38D2D6',
  '#7EDBE0',
];

export const AllocationDonut: React.FC<{
  items: { label: string; value: number; pct: number }[];
  centerLabel?: string;
  hideValues?: boolean;
  colors?: string[];
  stacked?: boolean;
}> = ({
  items,
  centerLabel = 'B3',
  hideValues = false,
  colors = TURQUOISE_SLICE_COLORS,
  stacked = false,
}) => {
  const size = 148;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  if (!items.length || items.every((i) => i.value <= 0)) {
    return (
      <div className="flex items-center justify-center py-6 text-sm text-[#47636B] dark:text-[#9AC9CE]">
        Cadastre registros para visualizar a distribuição.
      </div>
    );
  }

  let cumulative = 0;

  return (
    <div className={`flex flex-col ${stacked ? 'items-center' : 'sm:flex-row items-center'} gap-5`}>
      <div className="relative w-[148px] h-[148px] shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-[#EEF6F7] dark:text-[#073B44]"
            strokeWidth={strokeWidth}
          />
          {items.map((item, idx) => {
            const pct = Math.max(0, Math.min(100, item.pct));
            const dash = (pct / 100) * circumference;
            const offset = -(cumulative / 100) * circumference;
            cumulative += pct;
            return (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={colors[idx % colors.length]}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-display text-lg font-bold text-[#03454F] dark:text-[#E4F5F6]">
            {centerLabel}
          </span>
        </div>
      </div>

      {!stacked && (
        <div className="flex-1 w-full space-y-2">
          {items.map((item, idx) => (
            <div key={item.label} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: colors[idx % colors.length],
                  }}
                />
                <span className="truncate text-[#102F38] dark:text-[#E4F5F6] font-medium">
                  {item.label}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="text-xs text-[#47636B] dark:text-[#9AC9CE]">
                  {formatBRL(item.value, hideValues)}
                </span>
                <span className="font-semibold text-[#03454F] dark:text-[#B9E5E8] w-12 text-right">
                  {formatNumber(item.pct, 0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const TrendAreaChart: React.FC<{
  points: { label: string; value: number }[];
  secondaryPoints?: { label: string; value: number }[];
  height?: number;
  hideValues?: boolean;
  emptyMessage?: string;
}> = ({
  points,
  secondaryPoints,
  height = 140,
  hideValues = false,
  emptyMessage = 'Histórico insuficiente registrado para exibir gráfico de evolução.',
}) => {
  if (!points || points.length < 2) {
    return (
      <div className="rounded-2xl border border-dashed border-[#DCEEEF] dark:border-[#0E4A54] bg-[#F4FAFA] dark:bg-[#032930] px-4 py-8 text-center text-xs text-[#4E6F75] dark:text-[#9AC9CE]">
        {emptyMessage}
      </div>
    );
  }

  const width = 460;
  const padX = 16;
  const padY = 16;
  const allVals = [
    ...points.map((p) => p.value),
    ...(secondaryPoints ? secondaryPoints.map((p) => p.value) : []),
  ];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const span = Math.max(0.01, maxVal - minVal);

  const toCoords = (arr: { label: string; value: number }[]) =>
    arr.map((p, idx) => {
      const x =
        padX + (idx / Math.max(1, arr.length - 1)) * (width - padX * 2);
      const y =
        height - padY - ((p.value - minVal) / span) * (height - padY * 2);
      return { x, y, ...p };
    });

  const coords = toCoords(points);
  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${
    height - padY
  } L ${coords[0].x.toFixed(1)} ${height - padY} Z`;

  const secCoords = secondaryPoints ? toCoords(secondaryPoints) : null;
  const secPath = secCoords
    ? secCoords
        .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
        .join(' ')
    : null;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Gráfico de evolução"
      >
        <defs>
          <linearGradient id="niloAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00B8BD" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#00B8BD" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#niloAreaFill)" />
        {secPath && (
          <path
            d={secPath}
            fill="none"
            stroke="#47636B"
            strokeWidth="2"
            strokeDasharray="5 4"
            opacity="0.7"
          />
        )}
        <path
          d={linePath}
          fill="none"
          stroke="#00B8BD"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((c) => (
          <circle
            key={c.label}
            cx={c.x}
            cy={c.y}
            r="3.5"
            fill="#03454F"
            stroke="#00B8BD"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="flex items-center justify-between text-[11px] text-[#47636B] dark:text-[#9AC9CE] mt-1 px-1 tabular-nums">
        {points.map((p) => (
          <span key={p.label} className="truncate">
            {p.label}
          </span>
        ))}
      </div>
      {!hideValues && (
        <div className="flex items-center justify-between text-[11px] text-[#47636B] dark:text-[#9AC9CE] mt-1 px-1 tabular-nums">
          <span>Mín: {formatBRL(minVal)}</span>
          <span>Máx: {formatBRL(maxVal)}</span>
        </div>
      )}
    </div>
  );
};
