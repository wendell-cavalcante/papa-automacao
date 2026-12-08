import { app, BrowserWindow, dialog, globalShortcut, ipcMain, screen } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import started from 'electron-squirrel-startup';
import { readItems, readSheetNames } from './excel';
import { readPdfItems } from './pdf';
import { NfAutomation } from './automation';
import type { OpenedWorkbook, NfItem, WindowMode, Phase, RunMode } from './types';

/** Ícone do app (P vermelho): pasta assets do projeto em desenvolvimento, ou ao lado do executável. */
function resolveIcon(): string | undefined {
  const file = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const candidates = [path.join(app.getAppPath(), 'assets', file), path.join(process.resourcesPath ?? '', file)];
  return candidates.find((p) => fs.existsSync(p));
}

const isPdf = (filePath: string) => path.extname(filePath).toLowerCase() === '.pdf';

if (started) app.quit();

const MAIN_SIZE = { width: 720, height: 540 };
const OVERLAY_SIZE = { width: 310, height: 135 };
const OVERLAY_MARGIN = 16;

let mainWindow: BrowserWindow | null = null;
const automation = new NfAutomation(() => mainWindow);

function resolvePreload() {
  const found = ['preload.cjs', 'preload.js', 'preload.mjs']
    .map((f) => path.join(__dirname, f))
    .find((p) => fs.existsSync(p));
  return found ?? path.join(__dirname, 'preload.cjs');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    ...MAIN_SIZE,
    icon: resolveIcon(),
    minWidth: 680,
    minHeight: 480,
    frame: false,
    title: 'PAPA Automação',
    center: true,
    alwaysOnTop: false,
    backgroundColor: '#121212',
    webPreferences: {
      preload: resolvePreload(),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }
  mainWindow.on('maximize', () => mainWindow?.webContents.send('win:maximized', true));
  mainWindow.on('unmaximize', () => mainWindow?.webContents.send('win:maximized', false));
  mainWindow.on('closed', () => {
    automation.stop();
    mainWindow = null;
  });
}

function applyWindowMode(mode: WindowMode) {
  const win = mainWindow;
  if (!win) return;

  if (win.isMaximized()) win.unmaximize();

  if (mode === 'overlay') {
    win.setMinimumSize(OVERLAY_SIZE.width, OVERLAY_SIZE.height);
    win.setSize(OVERLAY_SIZE.width, OVERLAY_SIZE.height);
    const { workArea } = screen.getDisplayMatching(win.getBounds());
    win.setPosition(workArea.x + workArea.width - OVERLAY_SIZE.width - OVERLAY_MARGIN, workArea.y + OVERLAY_MARGIN);
    win.setAlwaysOnTop(true, 'screen-saver');
    // Não rouba o foco do NotWin ao clicar (clicar fora da tela de emissão a fecha)
    win.setFocusable(false);
  } else {
    win.setFocusable(true);
    win.setAlwaysOnTop(false);
    win.setMinimumSize(680, 480);
    win.setSize(MAIN_SIZE.width, MAIN_SIZE.height);
    win.center();
    win.focus();
  }
}

// ===== IPC =====
ipcMain.handle('excel:open', async (): Promise<OpenedWorkbook | null> => {
  const opts = {
    properties: ['openFile' as const],
    filters: [
      { name: 'Planilhas Excel (inclui macro) e PDF', extensions: ['xlsm', 'xlsx', 'xlsb', 'xls', 'pdf'] },
      { name: 'Todos os arquivos', extensions: ['*'] },
    ],
  };
  const result = mainWindow ? await dialog.showOpenDialog(mainWindow, opts) : await dialog.showOpenDialog(opts);
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  const fileName = path.basename(filePath);
  if (isPdf(filePath)) return { filePath, fileName, sheetNames: ['PDF'] }; // PDF não tem abas
  return { filePath, fileName, sheetNames: readSheetNames(filePath) };
});

ipcMain.handle('excel:read', async (_e, filePath: string, sheetName: string): Promise<NfItem[]> =>
  isPdf(filePath) ? readPdfItems(filePath) : readItems(filePath, sheetName),
);
ipcMain.handle('win:mode', (_e, mode: WindowMode) => applyWindowMode(mode));
ipcMain.on('win:close', () => mainWindow?.close());
ipcMain.on('win:minimize', () => mainWindow?.minimize());
ipcMain.on('win:toggle-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.handle('automation:start', (_e, items: NfItem[], refocus: boolean, phase?: Phase, mode?: RunMode) => {
  void automation.start(items, refocus, phase, mode ?? 'both'); // não bloqueia o invoke; progresso vai por eventos
});
ipcMain.on('automation:pause', () => automation.pause());

app.on('ready', () => {
  createWindow();
  // F1 (global): inicia/retoma a automação mesmo com o NotWin em foco
  globalShortcut.register('F1', () => mainWindow?.webContents.send('hotkey:play'));
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('before-quit', () => automation.dispose());
app.on('window-all-closed', () => app.quit());
