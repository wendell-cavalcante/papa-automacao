import type { ReactNode } from 'react';
import type { Theme } from '../types';
import { MoonIcon, SunIcon } from './Icons';

interface Props {
  theme: Theme;
  onChange: (t: Theme) => void;
  compact?: boolean;
}

/** Seletor segmentado Claro / Escuro com "pílula" deslizante. */
export function ThemeToggle({ theme, onChange, compact }: Props) {
  const btn = (t: Theme, label: string, icon: ReactNode) => (
    <button
      onClick={() => onChange(t)}
      className={`relative z-10 flex items-center justify-center gap-1.5 rounded-md ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${theme === t ? 'text-fg' : 'text-muted hover:text-fg'}`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="no-drag relative grid grid-cols-2 rounded-lg border border-line bg-canvas p-0.5">
      <span
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-line transition-transform duration-200 ease-out ${
          theme === 'dark' ? 'translate-x-full' : ''
        }`}
      />
      {btn('light', 'Claro', <SunIcon className={compact ? 'h-3 w-3' : 'h-4 w-4'} />)}
      {btn('dark', 'Escuro', <MoonIcon className={compact ? 'h-3 w-3' : 'h-4 w-4'} />)}
    </div>
  );
}
