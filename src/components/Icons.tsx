type P = { className?: string };

const stroke = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

// Logo: "P" vermelho em negrito (Montserrat ExtraBold convertida em contorno, não depende de fonte instalada)
export const LogoIcon = ({ className = 'h-7 w-7' }: P) => (
  <svg viewBox="0 0 100 100" fill="currentColor" className={`text-danger ${className}`}>
    <path d="M9.77 94.64V5.36H50.49Q62.76 5.36 71.66 9.34Q80.56 13.32 85.4 20.75Q90.23 28.18 90.23 38.36Q90.23 48.49 85.4 55.88Q80.56 63.27 71.66 67.29Q62.76 71.32 50.49 71.32H23.78L35.04 60.3V94.64ZM35.04 63.06 23.78 51.39H49.02Q56.93 51.39 60.84 47.93Q64.75 44.47 64.75 38.36Q64.75 32.2 60.84 28.75Q56.93 25.29 49.02 25.29H23.78L35.04 13.62Z" />
  </svg>
);

export const SunIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} className={className}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

export const MoonIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} className={className}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

export const OverlayIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} className={className}>
    <rect x="3" y="8" width="12" height="12" rx="2" />
    <path d="M9 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2" />
  </svg>
);

export const CloseIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} strokeWidth={2.4} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const FolderIcon = ({ className = 'h-5 w-5' }: P) => (
  <svg {...stroke} className={className}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
);

export const ChevronDownIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} strokeWidth={2.2} className={className}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const ArrowLeftIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} strokeWidth={2.2} className={className}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const PlayIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M7 4.5v15l13-7.5z" />
  </svg>
);

export const PauseIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <rect x="6" y="4.5" width="4.2" height="15" rx="1" />
    <rect x="13.8" y="4.5" width="4.2" height="15" rx="1" />
  </svg>
);

export const MinimizeIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} strokeWidth={2} className={className}>
    <path d="M5 12h14" />
  </svg>
);

export const MaximizeIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} strokeWidth={2} className={className}>
    <rect x="5" y="5" width="14" height="14" rx="1.5" />
  </svg>
);

export const RestoreIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} strokeWidth={2} className={className}>
    <rect x="4" y="8" width="12" height="12" rx="1.5" />
    <path d="M8 8V6.5A1.5 1.5 0 0 1 9.5 5H18a1.5 1.5 0 0 1 1.5 1.5V15a1.5 1.5 0 0 1-1.5 1.5h-2" />
  </svg>
);

export const RefreshIcon = ({ className = 'h-4 w-4' }: P) => (
  <svg {...stroke} className={className}>
    <path d="M20 11a8 8 0 1 0-2.3 5.7" />
    <path d="M20 4v7h-7" />
  </svg>
);
