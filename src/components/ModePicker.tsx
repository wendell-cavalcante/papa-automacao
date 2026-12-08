import type { RunMode } from '../types';

interface Props {
  value: RunMode;
  onChange: (m: RunMode) => void;
  disabled?: boolean;
}

const OPTIONS: { mode: RunMode; label: string }[] = [
  { mode: 'both', label: 'Códigos e quantidades' },
  { mode: 'codes', label: 'Só códigos' },
  { mode: 'quantities', label: 'Só quantidades' },
  { mode: 'prices', label: 'Só venda' },
];

/** Escolha do que digitar: códigos e quantidades, só códigos, só quantidades ou só venda. */
export function ModePicker({ value, onChange, disabled }: Props) {
  const index = OPTIONS.findIndex((o) => o.mode === value);
  return (
    <div className={`no-drag relative grid grid-cols-4 rounded-lg border border-line bg-canvas p-0.5 ${disabled ? 'opacity-60' : ''}`}>
      <span
        className="absolute inset-y-0.5 left-0.5 rounded-md bg-line transition-transform duration-200 ease-out"
        style={{ width: 'calc((100% - 4px) / 4)', transform: `translateX(${index * 100}%)` }}
      />
      {OPTIONS.map((o) => (
        <button
          key={o.mode}
          onClick={() => onChange(o.mode)}
          disabled={disabled}
          className={`relative z-10 whitespace-nowrap rounded-md px-3 py-1.5 text-xs disabled:cursor-not-allowed ${
            value === o.mode ? 'text-fg' : 'text-muted enabled:hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
