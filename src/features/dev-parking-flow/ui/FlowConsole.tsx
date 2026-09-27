import { useEffect, useRef } from 'react';
import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
import type { FlowLogLevel } from '@shared/models/dev-flow.model';
import type { LogLine } from '../libs/use-flow-run';

const LEVEL: Record<FlowLogLevel, { tag: string; className: string }> = {
  info: { tag: 'INFO', className: 'text-on-ink/70' },
  success: { tag: ' OK ', className: 'text-success' },
  warn: { tag: 'WARN', className: 'text-warning' },
  error: { tag: 'FAIL', className: 'text-danger' },
};

function clock(iso: string): string {
  const date = new Date(iso);
  return `${date.toLocaleTimeString('vi-VN', { hour12: false })}.${String(date.getMilliseconds()).padStart(3, '0')}`;
}

// ============================================================
// Log của lượt test dạng terminal - tự cuộn xuống dòng mới nhất, con trỏ nhấp nháy khi đang chạy.
// ============================================================
export function FlowConsole({ logs, isRunning }: { logs: LogLine[]; isRunning: boolean }) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [logs.length]);

  return (
    <section className="overflow-hidden rounded-2xl bg-ink shadow-card">
      <header className="flex items-center gap-2 border-b border-ink-line px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-danger/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
        <span className="ml-2 flex items-center gap-1.5 text-xs font-semibold text-on-ink/70">
          <Icon name="terminal" size={13} />
          dev-flow · log
        </span>
        <span className="ml-auto font-mono text-[11px] text-on-ink/50">{logs.length} dòng</span>
      </header>
      <div ref={bodyRef} className="h-[260px] overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-relaxed">
        {logs.length === 0 && !isRunning && (
          <p className="text-on-ink/40">$ chưa chạy - chọn ảnh biển số rồi bấm chạy thử</p>
        )}
        {logs.map((line) => (
          <div key={line.id} className="flex animate-row-in gap-2 whitespace-pre-wrap">
            <span className="shrink-0 text-on-ink/40">{clock(line.at)}</span>
            <span className={clsx('shrink-0 font-bold', LEVEL[line.level].className)}>
              [{LEVEL[line.level].tag}]
            </span>
            {line.step && <span className="shrink-0 text-ink-accent">{line.step.padEnd(10)}</span>}
            <span className={clsx('min-w-0', LEVEL[line.level].className)}>{line.message}</span>
          </div>
        ))}
        {isRunning && <span className="inline-block h-4 w-2 animate-pulse bg-on-ink/70 align-middle" />}
      </div>
    </section>
  );
}
