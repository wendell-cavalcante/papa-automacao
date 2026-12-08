import type { ClickConfig } from './types';

export const DEFAULT_CLICK: ClickConfig = { x: 0, xQty: 0, y1: 0, y2: 0, visibleRows: 12 };

export const isCalibrated = (c: ClickConfig) => c.x > 0 && c.xQty > 0 && c.y2 > c.y1;

export function loadClick(): ClickConfig {
  try {
    const raw = localStorage.getItem('clickConfig');
    return raw ? { ...DEFAULT_CLICK, ...JSON.parse(raw) } : DEFAULT_CLICK;
  } catch {
    return DEFAULT_CLICK;
  }
}

export function saveClick(c: ClickConfig) {
  try {
    localStorage.setItem('clickConfig', JSON.stringify(c));
  } catch {
    /* ignora */
  }
}
