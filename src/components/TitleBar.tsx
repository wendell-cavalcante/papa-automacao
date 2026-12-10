import { useEffect, useState } from 'react';
import type { Theme, WindowMode } from '../types';
import { ThemeToggle } from './ThemeToggle';
import {
  ArrowLeftIcon,
  CloseIcon,
  LogoIcon,
  MaximizeIcon,
  MinimizeIcon,
  OverlayIcon,
  RestoreIcon,
} from './Icons';

interface Props {
  mode: WindowMode;
  theme: Theme;
  onTheme: (t: Theme) => void;
  onToggleMode: () => void;
}

const iconBtn =
  'no-drag flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-line hover:text-fg active:scale-90';

export function TitleBar({ mode, theme, onTheme, onToggleMode }: Props) {
  const overlay = mode === 'overlay';
  const [maximized, setMaximized] = useState(false);

  useEffect(() => window.api.onMaximizeChange(setMaximized), []);

  const closeBtn = (
    <button
      onClick={() => window.api.closeWindow()}
      title="Fechar"
      className="no-drag flex h-8 w-8 items-center justify-center rounded-md bg-danger text-white hover:bg-danger-hover active:scale-90"
    >
      <CloseIcon />
    </button>
  );

  if (overlay) {
    return (
      <header className="drag flex h-11 shrink-0 items-center justify-between border-b border-line bg-surface px-3">
        <button
          onClick={onToggleMode}
          className="no-drag flex items-center gap-1.5 rounded-md py-1 pr-2 text-xs font-semibold hover:text-muted active:scale-95"
        >
          <ArrowLeftIcon /> Voltar
        </button>
        <div className="flex items-center gap-2">
          <ThemeToggle theme={theme} onChange={onTheme} compact />
          {closeBtn}
        </div>
      </header>
    );
  }

  return (
    <header className="drag flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-4">
      <div className="flex items-center gap-3">
        <LogoIcon />
        <span className="text-lg font-semibold">Papa Automação</span>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle theme={theme} onChange={onTheme} />
        <span className="mx-1 h-6 w-px bg-line" />
        <button
          onClick={onToggleMode}
          className="no-drag flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs hover:bg-line active:scale-95"
        >
          <OverlayIcon /> Modo Sobreposição
        </button>
        <span className="mx-1 h-6 w-px bg-line" />
        <button onClick={() => window.api.minimizeWindow()} title="Minimizar" className={iconBtn}>
          <MinimizeIcon />
        </button>
        <button
          onClick={() => window.api.toggleMaximize()}
          title={maximized ? 'Restaurar' : 'Maximizar'}
          className={iconBtn}
        >
          {maximized ? <RestoreIcon /> : <MaximizeIcon />}
        </button>
        {closeBtn}
      </div>
    </header>
  );
}
