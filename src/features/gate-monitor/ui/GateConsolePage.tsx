import { clsx } from 'clsx';
import { useGateConsoleSocket } from '../libs/use-gate-console-socket';
import { useGates } from '../libs/use-gates';
import { Panel } from '@shared/ui/layout';
import { EntryColumn } from './EntryColumn';
import { ExitColumn } from './ExitColumn';

// ============================================================
// GateConsolePage - màn giám sát 1 gate (cặp camera vào/ra), chia 2 cột vào/ra. Cả 2 chiều chạy
// tự động theo đúng quy trình của trang "Test luồng gửi xe": quẹt thẻ là BE tự xử lý và phát
// tiến trình từng bước qua 1 kết nối WebSocket chung (useGateConsoleSocket); bảo vệ chỉ cần
// can thiệp ở khu "Xử lý thủ công" khi AI thất bại hoặc có nút khẩn cấp.
// ============================================================
export function GateConsolePage() {
  const {
    latestEntryEvent,
    latestExitEvent,
    overrideAlert,
    paymentConfirmedEvent,
    entryRun,
    exitRun,
    slots,
    isConnected,
  } = useGateConsoleSocket();
  const { gates } = useGates();
  const gate = gates[0] ?? null;

  return (
    <div className="flex flex-col gap-5">
      <Panel
        aside={
          <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
            {slots && (
              <span
                title={`${slots.occupiedSlots} xe trong bãi - cùng số với LED ở cổng`}
                className={clsx(
                  'mr-2 rounded-full px-2.5 py-0.5 font-semibold',
                  slots.availableSlots === 0 ? 'bg-danger/10 text-danger' : 'bg-accent text-main'
                )}
              >
                Chỗ trống {slots.availableSlots}/{slots.totalSlots}
              </span>
            )}
            <span
              className={clsx(
                'h-2 w-2 rounded-full',
                isConnected ? 'bg-success animate-status-pulse' : 'bg-muted'
              )}
            />
            {isConnected ? 'Đang kết nối realtime' : 'Mất kết nối realtime'}
            {gate && <span className="text-muted"> · {gate.name}</span>}
          </span>
        }
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <EntryColumn
            latestEvent={latestEntryEvent}
            overrideAlert={overrideAlert?.gate === 'exit' ? null : overrideAlert}
            run={entryRun}
            isConnected={isConnected}
          />
          <ExitColumn
            latestEvent={latestExitEvent}
            overrideAlert={overrideAlert?.gate === 'exit' ? overrideAlert : null}
            paymentConfirmedEvent={paymentConfirmedEvent}
            run={exitRun}
            isConnected={isConnected}
          />
        </div>
      </Panel>
    </div>
  );
}
