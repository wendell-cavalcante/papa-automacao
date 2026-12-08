import type { Phase } from '../types';

interface Props {
  value: Phase;
  onChange: (p: Phase) => void;
  compact?: boolean;
}

/** Escolha da etapa em que a automação continua depois de pausada: Códigos ou Quantidades. */
export function PhasePicker({ value, onChange, compact }: Props) {
  const btn = (p: Phase, label: string) => (
    <button
      onClick={() => onChange(p)}
      className={`relative z-10 rounded-md ${compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'} ${
        value === p ? 'text-fg' : 'text-muted hover:text-fg'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="no-drag relative grid grid-cols-2 rounded-lg border border-line bg-canvas p-0.5">
      <span
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-line transition-transform duration-200 ease-out ${
          value === 'quantities' ? 'translate-x-full' : ''
        }`}
      />
      {btn('codes', 'Códigos')}
      {btn('quantities', 'Quantidades')}
    </div>
  );
}
