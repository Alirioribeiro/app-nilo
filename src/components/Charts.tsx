import React from 'react';
import { formatBRL, formatNumber } from '../utils/finance';

export const NILO_CHART_COLORS = [
  '#03454F', // petróleo
  '#007E89', // ação
  '#2A9D8F', // turquesa
  '#C9A24A', // dourado
  '#5E7F82', // secundário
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
  colors = NILO_CHART_COLORS,
  stacked = false,
}) => {
  const size = 148;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  if (!items.length || items.every((i) => i.value <= 0)) {
    return (
      <div className="flex items-center justify-center py-6 text-sm text-texto-secundario">
        Cadastre registros para visualizar a distribuição.
      </div>
    );
  }

  let cumulative = 0;

  return (
    <div
      className={`flex flex-col ${
        stacked ? 'items-center w-full' : 'sm:flex-row items-center'
      } gap-5`}
    >
      <div className="relative w-[148px] h-[148px] shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Gráfico de composição: ${items
            .map((i) => `${i.label} ${formatNumber(i.pct, 0)}%`)
            .join(', ')}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#B9D6D1"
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
          <span className="font-display text-lg font-bold text-petroleo">
            {centerLabel}
          </span>
        </div>
      </div>

      {stacked ? (
        <ul
          aria-label="Legenda de composição"
          className="w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs"
        >
          {items.map((item, idx) => (
            <li key={item.label} className="inline-flex items-center gap-1.5 nilo-numero">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: colors[idx % colors.length] }}
              />
              <span className="font-semibold text-texto">{item.label}</span>
              <span className="text-texto-secundario font-semibold">
                ({formatNumber(item.pct, 0)}%)
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ul aria-label="Legenda de composição" className="flex-1 w-full space-y-2">
          {items.map((item, idx) => (
            <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: colors[idx % colors.length],
                  }}
                />
                <span className="truncate text-texto font-medium">{item.label}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 nilo-numero">
                <span className="text-xs text-texto-secundario">
                  {formatBRL(item.value, hideValues)}
                </span>
                <span className="font-semibold text-petroleo w-12 text-right">
                  {formatNumber(item.pct, 0)}%
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const TrendAreaChart: React.FC<{
  points: { label: string; value: number }[];
  secondaryPoints?: { label: string; value: number }[];
  primaryLabel?: string;
  secondaryLabel?: string;
  height?: number;
  hideValues?: boolean;
  emptyMessage?: string;
}> = ({
  points,
  secondaryPoints,
  primaryLabel = 'Valor principal',
  secondaryLabel = 'Referência',
  height = 140,
  hideValues = false,
  emptyMessage = 'Histórico insuficiente registrado para exibir gráfico de evolução.',
}) => {
  if (!points || points.length < 2) {
    return (
      <div className="rounded-[16px] border border-dashed border-divisor bg-fundo px-4 py-8 text-center text-xs text-texto-secundario">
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
      const x = padX + (idx / Math.max(1, arr.length - 1)) * (width - padX * 2);
      const y = height - padY - ((p.value - minVal) / span) * (height - padY * 2);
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
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-texto-secundario">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="w-4 h-0.5 rounded-full bg-acao" />
          <span>Linha contínua: {primaryLabel}</span>
        </span>
        {secPath && (
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-4 h-0 border-t-2 border-dashed border-dourado"
            />
            <span>Linha tracejada: {secondaryLabel}</span>
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Gráfico de evolução: ${primaryLabel}${
          secPath ? ` comparado a ${secondaryLabel}` : ''
        }`}
      >
        <defs>
          <linearGradient id="niloAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2A9D8F" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2A9D8F" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#niloAreaFill)" />
        {secPath && (
          <path
            d={secPath}
            fill="none"
            stroke="#C9A24A"
            strokeWidth="2.2"
            strokeDasharray="5 4"
          />
        )}
        <path
          d={linePath}
          fill="none"
          stroke="#007E89"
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
            stroke="#2A9D8F"
            strokeWidth="2"
          />
        ))}
      </svg>

      <div className="flex items-center justify-between text-[11px] text-texto-secundario px-1 nilo-numero">
        {points.map((p) => (
          <span key={p.label} className="truncate">
            {p.label}
          </span>
        ))}
      </div>

      {!hideValues && (
        <div className="flex items-center justify-between text-[11px] font-medium text-texto-secundario px-1 nilo-numero">
          <span>Mínimo: {formatBRL(minVal)}</span>
          <span>Máximo: {formatBRL(maxVal)}</span>
        </div>
      )}
    </div>
  );
};
