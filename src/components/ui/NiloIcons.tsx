import React from 'react';

export interface NiloIconProps {
  size?: number;
  className?: string;
  filled?: boolean;
}

export const NiloHomeIcon: React.FC<NiloIconProps> = ({
  size = 24,
  className = '',
  filled = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M4.2 10.6 12 4.3l7.8 6.3V19a1.8 1.8 0 0 1-1.8 1.8H6A1.8 1.8 0 0 1 4.2 19v-8.4Z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 20.8v-5.6a2.4 2.4 0 0 1 4.8 0v5.6"
      stroke={filled ? '#03454F' : 'currentColor'}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NiloWalletIcon: React.FC<NiloIconProps> = ({
  size = 24,
  className = '',
  filled = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="3.2"
      y="6.2"
      width="17.6"
      height="13.2"
      rx="3"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
    />
    <path
      d="M5.5 6.2V5a1.8 1.8 0 0 1 1.8-1.8h10.2a1.8 1.8 0 0 1 1.8 1.8v1.2"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
    />
    <rect
      x="14.5"
      y="10.8"
      width="6.3"
      height="4.2"
      rx="1.5"
      fill={filled ? '#03454F' : 'none'}
      stroke={filled ? '#03454F' : 'currentColor'}
      strokeWidth={1.6}
    />
    <circle
      cx="16.8"
      cy="12.9"
      r="0.9"
      fill={filled ? '#C9A24A' : 'currentColor'}
    />
  </svg>
);

export const NiloInvestIcon: React.FC<NiloIconProps> = ({
  size = 24,
  className = '',
  filled = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="4"
      y="13.5"
      width="3.6"
      height="6.3"
      rx="1.2"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
    />
    <rect
      x="10.2"
      y="9.2"
      width="3.6"
      height="10.6"
      rx="1.2"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
    />
    <rect
      x="16.4"
      y="5.2"
      width="3.6"
      height="14.6"
      rx="1.2"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
    />
  </svg>
);

export const NiloAcademyIcon: React.FC<NiloIconProps> = ({
  size = 24,
  className = '',
  filled = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M2.8 9.2 12 4.8l9.2 4.4L12 13.6 2.8 9.2Z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.4 11.4v4.4c0 1.4 2.5 2.9 5.6 2.9s5.6-1.5 5.6-2.9v-4.4"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20.2 9.8v5.2"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
    />
  </svg>
);

export const NiloMenuIcon: React.FC<NiloIconProps> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M4.5 7.2h11.5M4.5 12h15M4.5 16.8h9.5"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
    />
    <circle cx="18.6" cy="7.2" r="1.8" fill="#C9A24A" />
  </svg>
);

export const NiloFusionIcon: React.FC<NiloIconProps> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M13.2 3.2 6.5 13h5l-0.7 7.8L17.5 11h-5l0.7-7.8Z"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
