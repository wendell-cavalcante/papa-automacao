import { useCallback, useEffect, useRef, useState } from 'react';
import type { NfItem, Phase, RunMode, Theme, WindowMode } from './types';
import { TitleBar } from './components/TitleBar';
import { MainView } from './components/MainView';
import { OverlayView } from './components/OverlayView';

const cleanMsg = (e: unknown) =>
  (e instanceof Error ? e.message : String(e)).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('theme') as Theme) ?? 'dark');
  const [mode, setMode] = useState<WindowMode>('main');

  const [filePath, setFilePath] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sheet, setSheet] = useState('');
  const [items, setItems] = useState<NfItem[]>([]);
  const [startAt, setStartAt] = useState(1); // item (1, 2, 3...) em que a automação começa

  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null); // aviso (não é erro), ex.: sobraram códigos
  const [phase, setPhase] = useState<Phase | null>(null); // etapa em andamento (vem do main)
  const [resumePhase, setResumePhase] = useState<Phase>('codes'); // etapa escolhida para continuar depois de pausar
  const [runMode, setRunMode] = useState<RunMode>(() => {
    const saved = localStorage.getItem('runMode');
    return saved === 'quantities' || saved === 'codes' || saved === 'prices' || saved === 'internal' ? saved : 'both';
  });

  // Tema
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('runMode', runMode);
  }, [runMode]);

  // Quando não está rodando, "começar no item" aponta para o primeiro item pendente (continua de onde parou)
  useEffect(() => {
    if (running) return;
    const i = items.findIndex((it) => it.status !== 'done');
    setStartAt(i === -1 ? 1 : i + 1);
  }, [running, items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Eventos do main process
  useEffect(() => {
    const offProgress = window.api.onProgress(({ index, status }) =>
      setItems((prev) => prev.map((it, i) => (i === index ? { ...it, status } : it))),
    );
    const offFinished = window.api.onFinished(() => {
      setRunning(false);
      setPaused(false);
      setPhase(null);
    });
    const offError = window.api.onError((msg) => setError(msg));
    const offStopped = window.api.onStopped(() => setError('Automação parada (Esc).'));
    const offPhase = window.api.onPhase((p) => {
      setPhase(p);
      setResumePhase(p); // ao pausar, o seletor já começa na etapa atual
    });
    const offAutoPause = window.api.onAutoPause((msg) => {
      setPaused(true); // já pausou no main; escolha a etapa e aperte Play/F1
      setNotice(msg);
    });
    return () => {
      offProgress();
      offFinished();
      offError();
      offStopped();
      offPhase();
      offAutoPause();
    };
  }, []);

  // Carrega itens ao trocar arquivo/aba
  useEffect(() => {
    if (!filePath || !sheet) return;
    setError(null);
    window.api
      .readSheet(filePath, sheet)
      .then((list) => {
        setItems(list);
        setStartAt(1);
      })
      .catch((e: unknown) => {
        setItems([]);
        setError(`Não foi possível ler a planilha: ${cleanMsg(e)}`);
        console.error(e);
      });
  }, [filePath, sheet]);

  const pickFile = useCallback(async () => {
    try {
      const wb = await window.api.openExcel();
      if (!wb) return;
      setError(null);
      setFilePath(wb.filePath);
      setFileName(wb.fileName);
      setSheetNames(wb.sheetNames);
      setSheet(wb.sheetNames[0] ?? '');
    } catch (e) {
      setError(`Não foi possível abrir o arquivo: ${cleanMsg(e)}`);
      console.error(e);
    }
  }, []);

  const toggleMode = () => {
    const next: WindowMode = mode === 'main' ? 'overlay' : 'main';
    setMode(next);
    void window.api.setWindowMode(next);
  };

  const play = (refocus: boolean) => {
    if (running && !paused) return; // já está rodando
    setError(null);
    setNotice(null);
    if (running && paused) {
      setPaused(false);
      void window.api.start(items, refocus, resumePhase); // retomar na etapa escolhida
      return;
    }
    if (items.length === 0) return;
    // Começa no item escolhido: os anteriores contam como já lançados; do escolhido em diante volta para "Aguardando"
    const from = Math.min(Math.max(startAt, 1), items.length) - 1;
    const list = items.map((it, i) => ({ ...it, status: (i < from ? 'done' : 'waiting') as NfItem['status'] }));
    setItems(list);
    setRunning(true);
    setResumePhase(runMode === 'quantities' || runMode === 'prices' || runMode === 'internal' ? 'quantities' : 'codes');
    void window.api.start(list, refocus, undefined, runMode);
  };

  const pause = () => {
    window.api.pause();
    setPaused(true);
  };

  const resetItems = () => {
    setItems((prev) => prev.map((it) => ({ ...it, status: 'waiting' as const })));
    setStartAt(1);
    setError(null);
    setNotice(null);
  };

  // Cada modo tem o seu próprio progresso: ao trocar de modo, tudo volta para "Aguardando" (do zero, desde a primeira linha)
  const changeMode = (m: RunMode) => {
    if (m === runMode) return;
    setRunMode(m);
    resetItems();
  };

  // F1 (atalho global vindo do main process) aciona o mesmo "Play" do botão
  const playRef = useRef(play);
  playRef.current = play;
  useEffect(() => window.api.onPlayHotkey(() => playRef.current(document.hasFocus())), []);

  return (
    <div className="flex h-full flex-col border border-line bg-canvas text-fg">
      <TitleBar mode={mode} theme={theme} onTheme={setTheme} onToggleMode={toggleMode} />
      <div key={mode} className="flex min-h-0 flex-1 animate-fade-in flex-col">
      {mode === 'main' ? (
        <MainView
          fileName={fileName}
          sheetNames={sheetNames}
          sheet={sheet}
          items={items}
          running={running}
          paused={paused}
          error={error}
          notice={notice}
          phase={phase}
          resumePhase={resumePhase}
          onResumePhase={setResumePhase}
          runMode={runMode}
          onRunMode={changeMode}
          onReset={resetItems}
          startAt={startAt}
          onStartAt={setStartAt}
          onPick={pickFile}
          onSheet={setSheet}
          onPlay={() => play(true)}
          onPause={pause}
        />
      ) : (
        <OverlayView
          items={items}
          running={running}
          paused={paused}
          error={error}
          phase={phase}
          resumePhase={resumePhase}
          onResumePhase={setResumePhase}
          runMode={runMode}
          onPlay={() => play(false)}
          onPause={pause}
        />
      )}
      </div>
    </div>
  );
}
