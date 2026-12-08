import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Lê o arquivo; se estiver bloqueado (ex.: aberto no Excel), lê uma cópia temporária. */
export function readFileSafe(filePath: string): Buffer {
  try {
    return fs.readFileSync(filePath);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? '';
    if (!['EBUSY', 'EPERM', 'EACCES'].includes(code)) throw err;
    const tmp = path.join(os.tmpdir(), `nf-${Date.now()}${path.extname(filePath)}`);
    fs.copyFileSync(filePath, tmp);
    try {
      return fs.readFileSync(tmp);
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }
}
