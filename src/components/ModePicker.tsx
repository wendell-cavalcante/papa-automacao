import type { RunMode } from '../types';

interface Props {
  value: RunMode;
  onChange: (m: RunMode) => void;
  disabled?: boolean;
}

const OPTIONS: { mode: RunMode; label: string }[] = [
  { mode: 'both', label: 'Códigos e quantidades' },
  { mode: 'codes', label: 'Códigos' },
  { mode: 'quantities', label: 'Quantidades' },
  { mode: 'prices', label: 'Venda' },
  { mode: 'internal', label: 'Código interno' },
];

/** Escolha do que digitar. Quebra em mais de uma linha se a janela for estreita. */
export function ModePicker({ value, onChange, disabled }: Props) {
  return (
    <div className={`no-drag flex flex-wrap gap-0.5 rounded-lg border border-line bg-canvas p-0.5 ${disabled ? 'opacity-60' : ''}`}>
      {OPTIONS.map((o) => (
        <button
          key={o.mode}
          onClick={() => onChange(o.mode)}
          disabled={disabled}
          className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs transition-colors duration-200 disabled:cursor-not-allowed ${
            value === o.mode ? 'bg-line text-fg' : 'text-muted enabled:hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
