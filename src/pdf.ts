import { getDocumentProxy } from 'unpdf';
import { readFileSafe } from './files';
import type { NfItem } from './types';

// Células da mesma linha podem ter a posição vertical um pouco diferente (ex.: a coluna Pedido ~2,7 acima das outras).
// Linhas vizinhas ficam a ~13 de distância, então 4,5 junta as células certas sem misturar linhas.
const ROW_TOLERANCE = 4.5;

interface Piece {
  str: string;
  x: number;
  y: number;
}

/** Lê o PDF e devolve as linhas de texto (agrupa os pedaços de texto pela posição vertical). */
async function readPdfLines(filePath: string): Promise<string[]> {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSafe(filePath)));
  const lines: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    const pieces: Piece[] = [];
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      pieces.push({ str: item.str.trim(), x: item.transform[4], y: item.transform[5] });
    }

    // de cima para baixo; dentro da linha, da esquerda para a direita
    pieces.sort((a, b) => b.y - a.y || a.x - b.x);

    let row: Piece[] = [];
    let rowY = 0;
    const flush = () => {
      if (row.length) lines.push(row.sort((a, b) => a.x - b.x).map((r) => r.str).join(' '));
      row = [];
    };
    for (const piece of pieces) {
      if (row.length === 0 || Math.abs(piece.y - rowY) > ROW_TOLERANCE) {
        flush();
        rowY = piece.y;
      }
      row.push(piece);
    }
    flush();
  }
  return lines;
}

/**
 * Linha de item do PDF. O código digitado é o **Código Loja** (3º número da linha, igual à coluna C da planilha).
 * A quantidade é o **Pedido**. Como o layout muda de PDF para PDF, usamos a *Data Validade* como âncora:
 *
 *  - Venda:   "... 7800 04/05/2027 R$ 8,9820 960 R$ 8.622,7200"  → depois da data: R$ venda, **Pedido**, R$ NF venda
 *  - Retorno: "... 120 20/07/2028 120"                            → depois da data: **Pedido**
 *
 * Depois da data, remove-se os valores "R$ ..." e o último número que sobra é o Pedido.
 */
const ROW_WITH_DATE = /^(\d+)\s+(\d+)\s+(\d+)\s+.+?\s\d{2}\/\d{2}\/\d{4}(?:\s+(.*))?$/;
// Plano B (PDF sem Data Validade): termina com um valor "R$ ..." e o Pedido é o número logo antes dele
const ROW_ENDS_WITH_MONEY = /^(\d+)\s+(\d+)\s+(\d+)\s+.+\s(\d+(?:,\d+)?)\s+R\$\s*\d[\d.]*,\d+$/;

/** "1.234,5600" → "1234,5600" (tira o ponto de milhar; o "R$" já foi descartado pelo regex). */
const cleanPrice = (s: string) => s.replace(/\./g, '');

function parseLine(line: string): { code: string; quantity: number; price?: string; internalCode: string } | null {
  let m = ROW_WITH_DATE.exec(line);
  if (m) {
    const rest = m[4] ?? '';
    const withoutMoney = rest.replace(/R\$\s*[\d.]*\d(?:,\d+)?/g, ' ');
    const nums = withoutMoney.match(/\d+(?:,\d+)?/g);
    if (!nums) return null;
    // Venda = o valor "R$" que vem logo antes do Pedido (no PDF de retorno não existe)
    const tokens = [...rest.matchAll(/R\$\s*([\d.]*\d(?:,\d+)?)|(\d+(?:,\d+)?)/g)];
    let lastNum = -1;
    tokens.forEach((t, i) => {
      if (t[2] !== undefined) lastNum = i;
    });
    const before = lastNum > 0 ? tokens[lastNum - 1] : undefined;
    const price = before && before[1] !== undefined ? cleanPrice(before[1]) : undefined;
    return { code: m[3], quantity: parseFloat(nums[nums.length - 1].replace(',', '.')), price, internalCode: m[1] };
  }
  m = ROW_ENDS_WITH_MONEY.exec(line);
  if (m) {
    const pm = new RegExp(`R\\$\\s*(\\d[\\d.]*,\\d+)\\s+${m[4].replace(',', '\\,')}\\s+R\\$`).exec(line);
    return { code: m[3], quantity: parseFloat(m[4].replace(',', '.')), price: pm ? cleanPrice(pm[1]) : undefined, internalCode: m[1] };
  }
  return null;
}

export function parsePdfLines(lines: string[]): NfItem[] {
  const items: NfItem[] = [];
  for (const raw of lines) {
    const row = parseLine(raw.replace(/\s+/g, ' ').trim());
    if (!row) continue; // cabeçalho, títulos, totais...
    if (!row.code || !Number.isFinite(row.quantity) || row.quantity <= 0) continue;
    items.push({ code: row.code, quantity: row.quantity, price: row.price, internalCode: row.internalCode, status: 'waiting' });
  }
  return items;
}

export async function readPdfItems(filePath: string): Promise<NfItem[]> {
  return parsePdfLines(await readPdfLines(filePath));
}
