import type { NfItem, Phase, RunMode } from '../types';
import { Controls, progressMessage } from './Controls';
import { PhasePicker } from './PhasePicker';

interface Props {
  items: NfItem[];
  running: boolean;
  paused: boolean;
  error: string | null;
  phase: Phase | null;
  resumePhase: Phase;
  onResumePhase: (p: Phase) => void;
  runMode: RunMode;
  onPlay: () => void;
  onPause: () => void;
}

export function OverlayView({ items, running, paused, error, phase, resumePhase, onResumePhase, runMode, onPlay, onPause }: Props) {
  const msg = error ?? progressMessage(items, running, phase, runMode);
  return (
    <main className="flex flex-1 flex-col justify-center gap-3 px-3">
      {running && paused && runMode === 'both' ? (
        // pausado: escolhe se continua digitando os códigos ou as quantidades
        <div className="flex items-center justify-center gap-2 text-xs text-muted">
          Continuar com: <PhasePicker value={resumePhase} onChange={onResumePhase} compact />
        </div>
      ) : (
        <div key={msg} className={`animate-fade-in text-center font-semibold ${error ? 'text-xs leading-tight' : 'text-lg'}`}>
          {msg}
        </div>
      )}
      <Controls running={running} paused={paused} canPlay={items.length > 0} onPlay={onPlay} onPause={onPause} />
    </main>
  );
}
