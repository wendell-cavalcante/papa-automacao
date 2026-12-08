import { useState } from 'react';
import type { ClickConfig } from '../types';
import { isCalibrated } from '../clickConfig';

interface Props {
  config: ClickConfig;
  onChange: (c: ClickConfig) => void;
}

const btn =
  'rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs hover:bg-line active:scale-95 disabled:opacity-50';

export function CalibrationView({ config, onChange }: Props) {
  const [busy, setBusy] = useState<'row1' | 'row2' | 'qty' | 'test' | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const ok = isCalibrated(config);

  const capture = async (which: 'row1' | 'row2' | 'qty') => {
    setBusy(which);
    setMsg(null);
    try {
      const p = await window.api.captureCursor(5);
      if (which === 'row1') onChange({ ...config, x: p.x, y1: p.y });
      else if (which === 'qty') onChange({ ...config, xQty: p.x });
      else onChange({ ...config, x: config.x || p.x, y2: p.y });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const test = async () => {
    setBusy('test');
    setMsg(null);
    try {
      await window.api.testClick(config);
      setMsg('Teste feito: o mouse clicou em Código e Quantidade da 1ª e da 2ª linha.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const row = (label: string, value: string, which: 'row1' | 'row2' | 'qty') => (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="font-semibold">{label}</div>
        <div className="text-xs text-muted">{value}</div>
      </div>
      <button className={btn} disabled={busy !== null} onClick={() => capture(which)}>
        {busy === which ? 'Capturando...' : 'Capturar'}
      </button>
    </div>
  );

  return (
    <main className="flex min-h-0 flex-1 animate-fade-in flex-col gap-3 overflow-auto p-4 text-sm">
      <p className="text-muted">
        Deixe o NotWin aberto na tela de itens. Ao clicar em Capturar, este app minimiza e você tem 5 segundos para
        colocar o mouse sobre o campo Código indicado. Um beep marca o momento da captura.
      </p>

      <section className="grid gap-3 rounded-xl border border-line bg-surface p-3">
        {row('1ª linha: campo Código', config.x > 0 ? `X ${config.x}, Y ${config.y1}` : 'Não definido', 'row1')}
        <div className="h-px bg-line" />
        {row('2ª linha: campo Código', config.y2 > 0 ? `X ${config.x}, Y ${config.y2}` : 'Não definido', 'row2')}
        <div className="h-px bg-line" />
        {row('Campo Quantidade (qualquer linha)', config.xQty > 0 ? `X ${config.xQty}` : 'Não definido', 'qty')}
        <div className="h-px bg-line" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold">Linhas visíveis na grade</div>
            <div className="text-xs text-muted">Depois dessa linha, o app clica sempre na última visível.</div>
          </div>
          <input
            type="number"
            min={2}
            max={60}
            value={config.visibleRows}
            onChange={(e) => onChange({ ...config, visibleRows: Math.max(2, Number(e.target.value) || 2) })}
            className="w-16 rounded-lg border border-line bg-canvas px-2 py-1.5 text-center outline-none"
          />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button className={btn} disabled={!ok || busy !== null} onClick={test}>
          {busy === 'test' ? 'Testando...' : 'Testar cliques'}
        </button>
        <span className={`text-xs ${ok ? 'text-green-500' : 'text-muted'}`}>
          {ok ? 'Calibrado' : 'Capture a 1ª linha, a 2ª linha (abaixo da 1ª) e o campo Quantidade.'}
        </span>
      </div>
      {msg && <div className="text-xs text-muted">{msg}</div>}
    </main>
  );
}
