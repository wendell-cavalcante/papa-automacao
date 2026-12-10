export type ItemStatus = 'waiting' | 'coded' | 'typing' | 'done'; // coded = código digitado, falta a quantidade
export type Phase = 'codes' | 'quantities'; // etapa 1 = códigos, etapa 2 = quantidades
export type RunMode = 'both' | 'codes' | 'quantities' | 'prices' | 'internal'; // códigos e quantidades | só códigos | só quantidades | só venda | só código interno
export type WindowMode = 'main' | 'overlay';
export type Theme = 'light' | 'dark';

export interface NfItem {
  code: string;
  quantity: number;
  /** Coluna "Venda" já com vírgula e sem "R$" (ex.: "10,2114"). Vazio quando a planilha/PDF não tem Venda. */
  price?: string;
  /** Coluna "Código Interno" (sem o "-"). Vazio quando não foi encontrado. */
  internalCode?: string;
  status: ItemStatus;
}

export interface OpenedWorkbook {
  filePath: string;
  fileName: string;
  sheetNames: string[];
}

export interface ProgressEvent {
  index: number;
  status: ItemStatus;
  done: number;
  total: number;
}

export interface Api {
  openExcel(): Promise<OpenedWorkbook | null>;
  readSheet(filePath: string, sheetName: string): Promise<NfItem[]>;
  setWindowMode(mode: WindowMode): Promise<void>;
  closeWindow(): void;
  minimizeWindow(): void;
  toggleMaximize(): void;
  onMaximizeChange(cb: (maximized: boolean) => void): () => void;
  onPlayHotkey(cb: () => void): () => void;
  /**
   * `phase` só vale ao retomar uma automação pausada: em qual etapa continuar.
   * `mode` (só ao iniciar): o que digitar — códigos e quantidades (padrão), só códigos, só quantidades, só venda ou só código interno.
   */
  start(items: NfItem[], refocus: boolean, phase?: Phase, mode?: RunMode): Promise<void>;
  pause(): void;
  onProgress(cb: (e: ProgressEvent) => void): () => void;
  onPhase(cb: (phase: Phase) => void): () => void;
  onAutoPause(cb: (message: string) => void): () => void;
  onFinished(cb: () => void): () => void;
  onError(cb: (message: string) => void): () => void;
  onStopped(cb: () => void): () => void;
}
