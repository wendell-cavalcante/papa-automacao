import * as XLSX from 'xlsx';
import { readFileSafe } from './files';
import type { NfItem } from './types';

const START_ROW_INDEX = 3; // linha 4 (índice base 0)
const COL_CODE = 2; // C  → código a partir de C4
const COL_QTY_L = 11; // L → "HORT PEDIDO", "FRUT JASP"
const COL_QTY_K = 10; // K → demais abas

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
/** Abas cujo nome contém FRUT ou HORT (ex.: "HORT PEDIDO", "FRUT JASP") leem a quantidade na coluna L. */
const usesColumnL = (sheetName: string) => /FRUT|HORT/.test(normalize(sheetName));

// Funciona com .xlsx e .xlsm (habilitada para macro). Macros (VBA) nunca são executadas.
function readWorkbook(filePath: string, opts: XLSX.ParsingOptions = {}) {
  return XLSX.read(readFileSafe(filePath), { type: 'buffer', cellDates: false, cellNF: true, ...opts });
}

export function readSheetNames(filePath: string): string[] {
  return readWorkbook(filePath, { bookSheets: true }).SheetNames;
}

/** Procura um cabeçalho (texto igual, sem acento/maiúscula) nas linhas do topo; sem achar, usa `fallback`. */
function findCol(rows: unknown[][], header: string, fallback: number): number {
  for (let r = 0; r < START_ROW_INDEX; r++) {
    const row = rows[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (typeof cell === 'string' && normalize(cell) === header) return c;
    }
  }
  return fallback;
}

/**
 * Número como aparece na planilha, com vírgula e sem "R$" (ex.: 9,481 em formato 0,0000 → "9,4810").
 * As casas decimais vêm do formato da célula; sem formato, até 4 casas.
 */
export function formatPrice(v: unknown, numFmt?: string): string | undefined {
  const n = toNumber(v);
  if (!Number.isFinite(n)) return undefined;
  let maxDec = 4;
  let minDec = 0;
  if (numFmt && numFmt.toLowerCase() !== 'general') {
    const section = numFmt.split(';')[0].replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '');
    const m = /\.([0#]+)/.exec(section);
    maxDec = m ? m[1].length : 0;
    minDec = m ? (m[1].match(/0/g) ?? []).length : 0;
  }
  let text = n.toFixed(maxDec);
  if (text.includes('.')) {
    let [int, dec] = text.split('.');
    while (dec.length > minDec && dec.endsWith('0')) dec = dec.slice(0, -1);
    text = dec ? `${int}.${dec}` : int;
  }
  return text.replace('.', ',');
}

function toNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') return parseFloat(v.trim().replace(',', '.'));
  return NaN;
}

export function readItems(filePath: string, sheetName: string): NfItem[] {
  const wb = readWorkbook(filePath, { sheets: sheetName });
  const ws = wb.Sheets[sheetName];
  if (!ws || !ws['!ref']) return [];

  // Garante que os índices de coluna/linha comecem em A1
  const range = XLSX.utils.decode_range(ws['!ref']);
  range.s.r = 0;
  range.s.c = 0;
  ws['!ref'] = XLSX.utils.encode_range(range);

  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: true, defval: null, blankrows: true });
  const qtyCol = usesColumnL(sheetName) ? COL_QTY_L : COL_QTY_K;
  // Venda: cabeçalho "Venda" ("NF VENDA" não conta); sem achar, a coluna logo antes do Pedido
  const priceCol = findCol(rows, 'VENDA', qtyCol - 1);
  // Código Interno: cabeçalho "Código Interno"; sem achar, a coluna A
  const internalCol = findCol(rows, 'CODIGO INTERNO', 0);

  const items: NfItem[] = [];
  for (let i = START_ROW_INDEX; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const rawCode = row[COL_CODE];
    const code = rawCode === null || rawCode === undefined ? '' : String(rawCode).trim();
    const quantity = toNumber(row[qtyCol]);
    if (!code || !Number.isFinite(quantity) || quantity <= 0) continue; // ignora vazias / qtd <= 0
    const priceCell = ws[XLSX.utils.encode_cell({ r: i, c: priceCol })];
    const price = formatPrice(row[priceCol], priceCell?.z === undefined ? undefined : String(priceCell.z));
    const rawInternal = row[internalCol];
    const internalCode = rawInternal === null || rawInternal === undefined ? undefined : String(rawInternal).trim() || undefined;
    items.push({ code, quantity, price, internalCode, status: 'waiting' });
  }
  return items;
}
