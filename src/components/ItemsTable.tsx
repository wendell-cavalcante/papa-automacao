import { useEffect, useRef } from 'react';
import type { ItemStatus, NfItem } from '../types';

const STATUS: Record<ItemStatus, { label: string; dot: string }> = {
  waiting: { label: 'Aguardando', dot: 'bg-muted/70' },
  typing: { label: 'Digitando...', dot: 'bg-fg animate-pulse' },
  coded: { label: 'Código ok', dot: 'bg-amber-500 animate-pop' },
  done: { label: 'Pronto', dot: 'bg-green-500 animate-pop' },
};

interface Props {
  items: NfItem[];
  emptyMessage: string;
  startAt: number; // 1-based
  showPrice?: boolean; // mostra a coluna Venda (modo "só venda")
  showInternal?: boolean; // mostra a coluna Código Interno (modo "só código interno")
  onPickStart?: (n: number) => void; // undefined = não clicável (rodando)
}

export function ItemsTable({ items, emptyMessage, startAt, showPrice, showInternal, onPickStart }: Props) {
  const activeRef = useRef<HTMLTableRowElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [items]);

  const th = 'border-r border-line px-4 py-2.5 font-semibold last:border-r-0';
  const td = 'border-r border-line px-4 py-2.5 last:border-r-0';

  return (
    <section className="min-h-0 flex-1 overflow-auto rounded-xl border border-line bg-canvas">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-surface text-left">
          <tr>
            <th className={`${th} w-16 text-muted`}>#</th>
            <th className={th}>Código</th>
            <th className={th}>Quantidade</th>
            {showInternal && <th className={th}>Código Interno</th>}
            {showPrice && <th className={th}>Venda</th>}
            <th className={th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={4 + (showPrice ? 1 : 0) + (showInternal ? 1 : 0)} className="animate-fade-in px-4 py-10 text-center text-muted">
                {emptyMessage}
              </td>
            </tr>
          )}
          {items.map((it, i) => {
            const isStart = i + 1 === startAt;
            return (
              <tr
                key={`${it.code}-${i}`}
                ref={it.status === 'typing' ? activeRef : undefined}
                style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
                onClick={onPickStart ? () => onPickStart(i + 1) : undefined}
                title={onPickStart ? 'Clique para começar a automação neste item' : undefined}
                className={`animate-rise-in border-t border-line transition-colors duration-300 ${
                  onPickStart ? 'cursor-pointer hover:bg-surface/70' : ''
                } ${it.status === 'typing' || isStart ? 'bg-surface' : ''}`}
              >
                <td className={`${td} text-muted`}>
                  {isStart ? '▸ ' : ''}
                  {i + 1}
                </td>
                <td className={`${td} ${isStart ? 'font-semibold' : ''}`}>{it.code}</td>
                <td className={td}>{it.quantity}</td>
                {showInternal && <td className={td}>{it.internalCode ?? <span className="text-muted">—</span>}</td>}
                {showPrice && <td className={td}>{it.price ?? <span className="text-muted">—</span>}</td>}
                <td className={td}>
                  <span className="inline-flex items-center gap-2.5">
                    <span key={it.status} className={`h-2.5 w-2.5 rounded-full ${STATUS[it.status].dot}`} />
                    {STATUS[it.status].label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
