import { contextBridge, ipcRenderer } from 'electron';
import type { Api } from './types';

const subscribe = <T,>(channel: string, cb: (payload: T) => void) => {
  const handler = (_e: unknown, payload: T) => cb(payload);
  ipcRenderer.on(channel, handler);
  return () => {
    ipcRenderer.removeListener(channel, handler);
  };
};

const api: Api = {
  openExcel: () => ipcRenderer.invoke('excel:open'),
  readSheet: (filePath, sheetName) => ipcRenderer.invoke('excel:read', filePath, sheetName),
  setWindowMode: (mode) => ipcRenderer.invoke('win:mode', mode),
  closeWindow: () => ipcRenderer.send('win:close'),
  minimizeWindow: () => ipcRenderer.send('win:minimize'),
  toggleMaximize: () => ipcRenderer.send('win:toggle-maximize'),
  onMaximizeChange: (cb) => subscribe('win:maximized', cb),
  onPlayHotkey: (cb) => subscribe('hotkey:play', cb),
  start: (items, refocus, phase, mode) => ipcRenderer.invoke('automation:start', items, refocus, phase, mode),
  pause: () => ipcRenderer.send('automation:pause'),
  onProgress: (cb) => subscribe('automation:progress', cb),
  onPhase: (cb) => subscribe('automation:phase', cb),
  onAutoPause: (cb) => subscribe('automation:autopause', cb),
  onFinished: (cb) => subscribe('automation:finished', cb),
  onError: (cb) => subscribe('automation:error', cb),
  onStopped: (cb) => subscribe('automation:stopped', cb),
};

contextBridge.exposeInMainWorld('api', api);
