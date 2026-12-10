import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { globalShortcut, type BrowserWindow } from 'electron';
import type { ItemStatus, NfItem, Phase, RunMode } from './types';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ===== Ajustes (ms / quantidades) =====
// Um pouco mais lento que o original para o NotWin não perder tecla (original: 500 / 150 / 300 / 15 / 80 / 5 / 10).
// Se ainda errar, aumente; se estiver lento demais, diminua aos poucos.
const DELAY_FOCUS = 600; // após devolver o foco ao NotWin
const DELAY_NO_REFOCUS = 200; // espera ao iniciar sem mexer no foco (F1 / modo sobreposição)
const DELAY_BEFORE_TYPING = 120; // espera depois de chegar na célula e ANTES de digitar (evita perder o "-")
const DELAY_AFTER_PREFIX = 60; // espera depois de digitar o "-" e antes dos números do código
const DELAY_AFTER_TYPING = 350; // espera depois de digitar um código ou uma quantidade
const DELAY_BETWEEN_KEYS = 30; // entre uma seta e outra
const DELAY_AFTER_ITEM = 120; // depois de descer para a próxima linha
const KEY_HOLD = 15; // tempo com a tecla apertada (ms)
const CHAR_GAP = 25; // intervalo entre um caractere e outro ao digitar (ms)
const CODE_PREFIX = '-'; // sinal digitado junto (sem espaço) antes do código

// Colunas entre Código e Quantidade: Descrição, NCM/SH, CEST, Cód.Benefício, CST, CFOP, Grp, Unid → 8 colunas
const COLS_TO_QTY = 9; // setas → do Código até a Quantidade (e ← na volta)

type Key = 'RIGHT' | 'LEFT' | 'DOWN' | 'UP';
const VK: Record<Key, number> = { RIGHT: 39, LEFT: 37, DOWN: 40, UP: 38 };
type Col = 'code' | 'qty';

// Script do PowerShell persistente (enviado em Base64: sem problemas de aspas).
// Tudo é enviado por keybd_event (teclado "de verdade"): nada de SendKeys, que mexia no Num Lock.
// O estado do Num Lock é conferido depois de cada digitação/seta e restaurado se mudar.
const PS_BOOT = `
$sh = New-Object -ComObject WScript.Shell
$cs = @'
using System;
using System.Runtime.InteropServices;
namespace W {
  public static class Nt {
    public static int Hold = ${KEY_HOLD};
    public static int Gap = ${CHAR_GAP};
    [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
    [DllImport("user32.dll")] static extern short VkKeyScan(char ch);
    [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint type);
    [DllImport("user32.dll")] static extern short GetKeyState(int vk);

    // Aperta e solta uma tecla. ext = true para setas (tecla "estendida", igual ao teclado físico)
    public static void Tap(byte vk, bool ext) {
      byte scan = (byte)MapVirtualKey(vk, 0);
      uint f = ext ? 1u : 0u;
      keybd_event(vk, scan, f, UIntPtr.Zero);
      System.Threading.Thread.Sleep(Hold);
      keybd_event(vk, scan, f | 2u, UIntPtr.Zero);
    }

    // Digita o texto tecla por tecla (fileira de números do teclado, não o teclado numérico)
    public static void TypeText(string s) {
      foreach (char c in s) {
        short k = VkKeyScan(c);
        if (k == -1) continue;
        byte vk = (byte)(k & 0xFF);
        bool shift = ((k >> 8) & 1) != 0;
        if (shift) { keybd_event(0x10, 0x2A, 0, UIntPtr.Zero); System.Threading.Thread.Sleep(15); }
        Tap(vk, false);
        if (shift) keybd_event(0x10, 0x2A, 2, UIntPtr.Zero);
        System.Threading.Thread.Sleep(Gap);
      }
    }

    public static bool NumLockOn() { return (GetKeyState(0x90) & 1) != 0; }
    public static void ToggleNumLock() { Tap(0x90, true); }
  }
}
'@
$global:nterr = ''
try { Add-Type -TypeDefinition $cs -ErrorAction Stop } catch { $global:nterr = $_.Exception.Message }
function NtOk { if ($global:nterr -eq '') { 'OK' } else { $global:nterr } }
function NtNumBase { $global:num0 = [W.Nt]::NumLockOn() }
function NtNumFix { if ([W.Nt]::NumLockOn() -ne $global:num0) { [W.Nt]::ToggleNumLock() } }
function NtType($t) { [W.Nt]::TypeText($t); NtNumFix }
function NtPress($vk, $n, $gap) { for ($i = 0; $i -lt $n; $i++) { [W.Nt]::Tap($vk, $true); Start-Sleep -Milliseconds $gap }; NtNumFix }
[Console]::Out.WriteLine('READY')
while (($l = [Console]::In.ReadLine()) -ne $null) {
  try { $o = Invoke-Expression $l; if ($null -ne $o) { [Console]::Out.WriteLine((($o | Out-String).Trim())) } } catch {}
  [Console]::Out.WriteLine('__NT_END__')
}
`;

/** Teclado via processo PowerShell persistente (sem módulos nativos). */
export class PowerShellKeyboard {
  private proc: ChildProcessWithoutNullStreams;
  private buffer = '';
  private collected: string[] = [];
  private waiters: Array<(out: string) => void> = [];
  private readyPromise: Promise<void>;
  private errText = '';
  dead = false;

  constructor() {
    const encoded = Buffer.from(PS_BOOT, 'utf16le').toString('base64');
    this.proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      windowsHide: true,
    });
    let resolveReady!: () => void;
    let rejectReady!: (e: Error) => void;
    this.readyPromise = new Promise((res, rej) => {
      resolveReady = res;
      rejectReady = rej;
    });
    this.proc.stderr.on('data', (c: Buffer) => {
      this.errText = (this.errText + c.toString()).slice(-400);
    });
    this.proc.on('error', (e) => {
      this.dead = true;
      rejectReady(e);
    });
    this.proc.on('exit', () => {
      this.dead = true;
      rejectReady(new Error(`O PowerShell fechou. ${this.errText}`.trim()));
      for (const w of this.waiters.splice(0)) w(''); // não deixa nada esperando para sempre
    });
    this.proc.stdout.on('data', (chunk: Buffer) => {
      this.buffer += chunk.toString();
      const lines = this.buffer.split(/\r?\n/);
      this.buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (line === 'READY') {
          this.collected = []; // descarta qualquer texto solto que veio antes
          resolveReady();
        } else if (line === '__NT_END__') {
          const out = this.collected.join('\n');
          this.collected = [];
          this.waiters.shift()?.(out);
        } else if (line) this.collected.push(line);
      }
    });
  }

  ready() {
    return this.readyPromise;
  }

  lastError() {
    return this.errText.trim();
  }

  private run(cmd: string) {
    return new Promise<string>((resolve) => {
      this.waiters.push(resolve);
      this.proc.stdin.write(cmd + '\n');
    });
  }

  /** 'OK' se o helper do teclado compilou; senão, a mensagem de erro. */
  async status() {
    return (await this.run('NtOk')).trim();
  }

  activate(title: string) {
    return this.run(`$null = $sh.AppActivate('${title.replace(/'/g, "''")}')`);
  }

  async typeText(text: string) {
    await this.run(`NtType '${text.replace(/'/g, "''")}'`);
  }

  /** Aperta a seta `times` vezes (tudo em um único comando, com pausa fixa entre as teclas). */
  async press(key: Key, times = 1) {
    if (times > 0) await this.run(`NtPress ${VK[key]} ${times} ${DELAY_BETWEEN_KEYS}`);
  }

  numBase() {
    return this.run('NtNumBase');
  }

  numFix() {
    return this.run('NtNumFix');
  }

  dispose() {
    this.proc.kill();
  }
}

export class NfAutomation {
  private kb: PowerShellKeyboard | null = null;
  private isRunning = false;
  private isPaused = false;
  private stopRequested = false;
  private stoppedByUser = false;
  private refocus = false; // true = traz o NotWin para frente (AppActivate) antes de digitar
  private requestedPhase: Phase | null = null; // etapa escolhida ao retomar depois de pausar
  private mode: RunMode = 'both'; // both = códigos e quantidades; codes = só códigos; quantities = só quantidades; prices = só venda; internal = só código interno
  private pos: { row: number; col: Col } = { row: 0, col: 'code' }; // onde o app acha que o cursor está no NotWin

  constructor(private getWindow: () => BrowserWindow | null) {}

  private send(channel: string, payload?: unknown) {
    const win = this.getWindow();
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
  }

  private async focusNotWin() {
    if (this.refocus) {
      await this.kb!.activate('NotWin');
      await sleep(DELAY_FOCUS);
    } else {
      // NotWin já está em foco (F1 / modo sobreposição): não mexe no foco, para não fechar a tela de emissão
      await sleep(DELAY_NO_REFOCUS);
    }
  }

  /** Ponto de parada entre itens. Espera enquanto estiver pausado. Retorna false se foi parado (Esc). */
  private async checkpoint(): Promise<boolean> {
    let wasPaused = false;
    while (this.isPaused && !this.stopRequested) {
      wasPaused = true;
      await sleep(50);
    }
    if (this.stopRequested) return false;
    if (wasPaused) await this.focusNotWin(); // retomar: devolve foco ao NotWin
    return true;
  }

  /** Leva o cursor até a linha/coluna pedida, a partir de onde ele está (UP/DOWN e depois LEFT/RIGHT). */
  private async goto(row: number, col: Col) {
    const kb = this.kb!;
    const dv = row - this.pos.row;
    if (dv !== 0) await kb.press(dv > 0 ? 'DOWN' : 'UP', Math.abs(dv));
    this.pos.row = row;
    if (col !== this.pos.col) {
      await kb.press(col === 'qty' ? 'RIGHT' : 'LEFT', COLS_TO_QTY);
      this.pos.col = col;
    }
  }

  async start(items: NfItem[], refocus: boolean, phaseOnResume?: Phase, mode: RunMode = 'both') {
    this.refocus = refocus;
    if (this.isRunning) {
      // retomar depois de pausar, na etapa escolhida
      if (phaseOnResume) this.requestedPhase = phaseOnResume;
      this.isPaused = false;
      return;
    }
    if (process.platform !== 'win32') {
      this.send('automation:error', 'A digitação automática só funciona no Windows.');
      this.send('automation:finished');
      return;
    }

    this.isRunning = true;
    this.isPaused = false;
    this.stopRequested = false;
    this.stoppedByUser = false;
    this.requestedPhase = null;
    this.mode = mode;

    // Esc para parar: só fica ativo enquanto a automação roda
    globalShortcut.register('Escape', () => this.stop());

    const total = items.length;
    // 'typing' que sobrou de uma execução anterior volta para 'waiting'
    const status: ItemStatus[] = items.map((i) => (i.status === 'typing' ? 'waiting' : i.status));
    const emit = (index: number, st: ItemStatus) => {
      status[index] = st;
      const done = status.filter((s) => s === 'done').length;
      this.send('automation:progress', { index, status: st, done, total });
    };

    try {
      if (!this.kb || this.kb.dead) this.kb = new PowerShellKeyboard();
      const kb = this.kb;
      await kb.ready();
      const st = await kb.status();
      if (st !== 'OK') throw new Error(`Falha ao preparar o teclado: ${st || kb.lastError() || 'sem detalhes'}`);
      await kb.numBase(); // guarda o estado do Num Lock para devolver igual no fim
      await this.focusNotWin();

      // O cursor deve estar na coluna Código da primeira linha ainda sem código
      // (ou, se todos os códigos já foram digitados, na linha logo depois do último).
      // No modo "só quantidades": o usuário se posiciona na coluna Quantidade da primeira linha
      // pendente (qualquer coluna serve, o app não se desloca para os lados: só digita e desce).
      const firstWaiting = status.indexOf('waiting');
      const firstPending = status.findIndex((s) => s !== 'done');
      // "Só venda" e "só código interno" funcionam igual ao de quantidades: o usuário se posiciona na coluna.
      const onePhase = this.mode === 'quantities' || this.mode === 'prices' || this.mode === 'internal'; // uma coluna só, sem se deslocar
      if (onePhase) this.pos = { row: firstPending === -1 ? 0 : firstPending, col: 'qty' };
      else this.pos = { row: firstWaiting === -1 ? total : firstWaiting, col: 'code' };

      let phase: Phase = onePhase ? 'quantities' : this.mode === 'codes' ? 'codes' : firstWaiting === -1 ? 'quantities' : 'codes';
      this.send('automation:phase', phase);

      while (true) {
        // pausa / parada entre itens
        if (!(await this.checkpoint())) break;

        // se o usuário escolheu outra etapa ao retomar, troca agora
        if (this.requestedPhase) {
          if (this.mode === 'both' && this.requestedPhase !== phase) {
            phase = this.requestedPhase;
            this.send('automation:phase', phase);
          }
          this.requestedPhase = null;
        }

        const next =
          onePhase
            ? status.findIndex((s) => s !== 'done') // só quantidades / só venda: qualquer item que ainda não terminou
            : this.mode === 'codes'
              ? status.indexOf('waiting') // só códigos: itens ainda sem código
              : status.indexOf(phase === 'codes' ? 'waiting' : 'coded');

        if (next === -1 && this.mode !== 'both') break; // nada mais a digitar neste modo

        if (next === -1) {
          if (phase === 'codes') {
            if (!status.includes('coded')) break; // nada mais a fazer
            phase = 'quantities'; // terminou os códigos: segue para as quantidades
            this.send('automation:phase', phase);
            continue;
          }
          // quantidades concluídas
          if (!status.includes('waiting')) break;
          // ainda sobraram códigos a digitar: pausa e deixa o usuário decidir
          phase = 'codes';
          this.send('automation:phase', phase);
          this.isPaused = true;
          this.send(
            'automation:autopause',
            'Quantidades concluídas, mas ainda faltam códigos. Escolha a etapa e aperte Play ou F1 para continuar.',
          );
          continue;
        }

        const { code, quantity, price, internalCode } = items[next];
        emit(next, 'typing');

        await this.goto(next, phase === 'codes' ? 'code' : 'qty');
        await sleep(DELAY_BEFORE_TYPING); // deixa o NotWin assentar na célula antes da primeira tecla
        if (phase === 'codes') {
          await kb.typeText(CODE_PREFIX); // "-" sozinho, com pausa, para não ser engolido
          await sleep(DELAY_AFTER_PREFIX);
          await kb.typeText(code);
        } else if (this.mode === 'internal') {
          // Código Interno digitado como está (sem "-"); item sem Código Interno: só desce a linha
          if (internalCode) await kb.typeText(internalCode);
        } else if (this.mode === 'prices') {
          // valor da coluna Venda com vírgula, sem "R$"; item sem Venda: não digita nada, só desce a linha
          if (price) await kb.typeText(price);
        } else {
          await kb.typeText(String(quantity).replace('.', ','));
        }
        await sleep(DELAY_AFTER_TYPING);
        await kb.press('DOWN', 1); // desce para a próxima linha (confirma o campo)
        this.pos.row = next + 1;
        await sleep(DELAY_AFTER_ITEM);

        // só códigos: o item termina aqui ("Concluído"); com as duas etapas, o código deixa o item em "Código ok"
        emit(next, phase === 'codes' && this.mode === 'both' ? 'coded' : 'done');
      }
    } catch (err) {
      this.send('automation:error', err instanceof Error ? err.message : String(err));
    } finally {
      globalShortcut.unregister('Escape');
      try {
        await this.kb?.numFix(); // garante o Num Lock como estava antes
      } catch {
        /* ignora */
      }
      this.isRunning = false;
      this.isPaused = false;
      this.requestedPhase = null;
      if (this.stoppedByUser) this.send('automation:stopped');
      this.send('automation:finished');
    }
  }

  pause() {
    if (this.isRunning) this.isPaused = true;
  }

  stop() {
    this.stopRequested = true;
    if (this.isRunning) this.stoppedByUser = true;
    this.isPaused = false;
  }

  dispose() {
    this.stop();
    this.kb?.dispose();
    this.kb = null;
  }
}
