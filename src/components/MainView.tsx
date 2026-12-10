import { useState } from 'react';
import type { NfItem, Phase, RunMode } from '../types';
import { Tabs } from './Tabs';
import { FileSelector } from './FileSelector';
import { ItemsTable } from './ItemsTable';
import { Controls, progressMessage, progressPercent } from './Controls';
import { PhasePicker } from './PhasePicker';
import { ModePicker } from './ModePicker';

interface Props {
  fileName: string | null;
  sheetNames: string[];
  sheet: string;
  items: NfItem[];
  running: boolean;
  paused: boolean;
  error: string | null;
  notice: string | null;
  phase: Phase | null;
  resumePhase: Phase;
  onResumePhase: (p: Phase) => void;
  runMode: RunMode;
  onRunMode: (m: RunMode) => void;
  onReset: () => void;
  startAt: number;
  onStartAt: (n: number) => void;
  onPick: () => void;
  onSheet: (name: string) => void;
  onPlay: () => void;
  onPause: () => void;
}

export function MainView(p: Props) {
  const [tab, setTab] = useState('Lançar NF');
  const total = p.items.length;
  const notice = p.error ?? p.notice;
  const missing = (field: 'price' | 'internalCode') =>
    p.items.filter((i, idx) => idx + 1 >= p.startAt && !i[field]).length;
  const skipWarn = (n: number, what: string) =>
    n > 0 ? ` · atenção: ${n} ${n === 1 ? `item sem ${what} será pulado` : `itens sem ${what} serão pulados`}` : '';
  const idleHint =
    p.runMode === 'quantities'
      ? ` · cursor na coluna Quantidade do item ${p.startAt} · F1 para iniciar`
      : p.runMode === 'prices'
        ? ` · cursor na coluna Venda do item ${p.startAt} · F1 para iniciar` + skipWarn(missing('price'), 'Venda')
        : p.runMode === 'internal'
          ? ` · cursor na coluna Código Interno do item ${p.startAt} · F1 para iniciar` +
            skipWarn(missing('internalCode'), 'Código Interno')
          : ' · F1 para iniciar';
  const text =
    notice ??
    progressMessage(p.items, p.running, p.phase, p.runMode) +
      (p.running && !p.paused ? ' · Esc para parar' : p.paused ? ' · Pausado' : total > 0 ? idleHint : '');

  return (
    <>
      <Tabs active={tab} onChange={setTab} />

      {tab === 'Lançar NF' ? (
        <main key={tab} className="flex min-h-0 flex-1 animate-fade-in flex-col gap-3 p-4">
          <FileSelector
            fileName={p.fileName}
            sheetNames={p.sheetNames}
            sheet={p.sheet}
            disabled={p.running}
            onPick={p.onPick}
            canReset={!p.running && p.items.some((i) => i.status !== 'waiting')}
            onReset={p.onReset}
            startAt={p.startAt}
            total={total}
            onStartAt={p.onStartAt}
            onSheet={p.onSheet}
          />
          <div className="flex items-center gap-2 text-xs text-muted">
            Digitar: <ModePicker value={p.runMode} onChange={p.onRunMode} disabled={p.running} />
          </div>
          <ItemsTable
            items={p.items}
            startAt={p.startAt}
            showPrice={p.runMode === 'prices'}
            showInternal={p.runMode === 'internal'}
            onPickStart={p.running ? undefined : p.onStartAt}
            emptyMessage={
              p.fileName
                ? 'Nenhum item encontrado neste arquivo (planilha: código na coluna C e quantidade maior que 0, a partir da linha 4; PDF: linhas com Código Loja e Pedido).'
                : 'Escolha uma planilha Excel ou um PDF para carregar os itens.'
            }
          />
        </main>
      ) : (
        <main key={tab} className="flex flex-1 animate-fade-in items-center justify-center text-sm text-muted">
          Novas automações aparecerão aqui.
        </main>
      )}

      <footer className="flex shrink-0 items-center gap-4 border-t border-line bg-surface px-4 py-3">
        <div className="min-w-0 flex-1">
          <div
            className={`mb-2 text-sm ${notice ? 'max-h-12 select-text overflow-auto text-xs leading-snug' : 'truncate'}`}
            title={notice ?? undefined}
          >
            {text}
          </div>
          {p.running && p.paused && p.runMode === 'both' && (
            <div className="mb-2 flex items-center gap-2 text-xs text-muted">
              Continuar com: <PhasePicker value={p.resumePhase} onChange={p.onResumePhase} />
            </div>
          )}
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className="h-full rounded-full bg-danger transition-[width] duration-500 ease-out"
              style={{ width: `${progressPercent(p.items, p.runMode)}%` }}
            />
          </div>
        </div>
        <span className="h-10 w-px bg-line" />
        <div className="w-72">
          <Controls
            running={p.running}
            paused={p.paused}
            canPlay={total > 0}
            onPlay={p.onPlay}
            onPause={p.onPause}
          />
        </div>
      </footer>
    </>
  );
}
