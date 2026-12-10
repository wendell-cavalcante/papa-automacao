import type { NfItem, Phase, RunMode } from '../types';
import { PauseIcon, PlayIcon } from './Icons';

interface Props {
  running: boolean;
  paused: boolean;
  canPlay: boolean;
  onPlay: () => void;
  onPause: () => void;
}

const base =
  'flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-95 disabled:opacity-40 disabled:active:scale-100';

/** Botões Play / Pausar — compartilhados entre a tela principal e o overlay. */
export function Controls({ running, paused, canPlay, onPlay, onPause }: Props) {
  const playDisabled = !canPlay || (running && !paused);
  const pauseDisabled = !running || paused;
  return (
    <div className="flex gap-2.5">
      <button
        onClick={onPlay}
        disabled={playDisabled}
        title="Play (F1)"
        className={`${base} bg-black text-white enabled:hover:opacity-85 dark:bg-white dark:text-black`}
      >
        <PlayIcon /> Play
      </button>
      <button
        onClick={onPause}
        disabled={pauseDisabled}
        className={`${base} bg-danger text-white enabled:hover:bg-danger-hover`}
      >
        <PauseIcon /> Pausar
      </button>
    </div>
  );
}

export function progressMessage(items: NfItem[], running: boolean, phase: Phase | null, runMode: RunMode = 'both') {
  const total = items.length;
  if (total === 0) return 'Nenhum item carregado';
  const coded = items.filter((i) => i.status === 'coded' || i.status === 'done').length;
  const done = items.filter((i) => i.status === 'done').length;
  if (running && phase === 'codes') return `Códigos: ${coded} de ${total}`;
  if (running && phase === 'quantities') {
    const label = runMode === 'prices' ? 'Vendas' : runMode === 'internal' ? 'Códigos internos' : 'Quantidades';
    return `${label}: ${done} de ${total}`;
  }
  if (done === total) return `Concluído: ${total} itens`;
  return `Faltam ${total - done} de ${total} itens`;
}

/**
 * Barra de progresso. "Códigos e quantidades": metade para os códigos, metade para as quantidades.
 * Os outros modos (Códigos, Quantidades, Venda, Código interno) têm progresso próprio: itens concluídos ÷ total.
 */
export function progressPercent(items: NfItem[], runMode: RunMode = 'both') {
  const total = items.length;
  if (total === 0) return 0;
  if (runMode !== 'both') return (items.filter((i) => i.status === 'done').length / total) * 100;
  const coded = items.filter((i) => i.status === 'coded' || i.status === 'done').length;
  const done = items.filter((i) => i.status === 'done').length;
  return ((coded + done) / (2 * total)) * 100;
}
