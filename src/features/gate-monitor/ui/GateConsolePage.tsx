import { clsx } from 'clsx';
import { useFocusMode } from '@shared/hooks/use-focus-mode';
import { FocusModeButton } from '@shared/ui/MonitorColumn';
import { useGateConsoleSocket } from '../libs/use-gate-console-socket';
import { useGates } from '../libs/use-gates';
import { EntryColumn } from './EntryColumn';
import { ExitColumn } from './ExitColumn';

// ============================================================
// GateConsolePage - màn giám sát 1 gate (cặp camera vào/ra), chia 2 cột vào/ra. Cả 2 chiều chạy
// tự động theo đúng quy trình của trang "Test luồng gửi xe": quẹt thẻ là BE tự xử lý và phát
// tiến trình từng bước qua 1 kết nối WebSocket chung (useGateConsoleSocket). AI thất bại thì bật
// popup nhập biển số, tab Thủ công dùng khi bảo vệ tự xử lý xe không có thẻ hoặc có nút khẩn cấp.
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
  const focus = useFocusMode();

  return (
    <div className={clsx('flex flex-col', focus.active ? 'h-full gap-3 p-3' : 'gap-4')}>
      {/* Hàng trạng thái: số chỗ trống (cùng số với LED ở cổng) + kết nối realtime */}
      <div className="flex flex-wrap items-center gap-2.5">
        {slots && (
          <span
            title={`${slots.occupiedSlots} xe trong bãi - cùng số với LED ở cổng`}
            className={clsx(
              'flex h-9 items-center gap-1.5 rounded-full px-4 text-[14px] shadow-card',
              slots.availableSlots === 0 ? 'bg-danger text-white' : 'bg-surface text-muted'
            )}
          >
            Chỗ trống
            <strong className={clsx('font-semibold tabular-nums', slots.availableSlots === 0 ? 'text-white' : 'text-main')}>
              {slots.availableSlots}/{slots.totalSlots}
            </strong>
          </span>
        )}
        <span className="flex h-9 items-center gap-2 rounded-full bg-surface px-4 text-[14px] text-muted shadow-card">
          <span
            className={clsx('h-2 w-2 rounded-full', isConnected ? 'animate-status-pulse bg-success' : 'bg-faint')}
          />
          <span className={isConnected ? 'font-medium text-main' : undefined}>
            {isConnected ? 'Đang kết nối realtime' : 'Mất kết nối realtime'}
            {gate && `, ${gate.name}`}
          </span>
        </span>
        <FocusModeButton active={focus.active} onToggle={focus.active ? focus.exit : focus.enter} />
      </div>

      <div
        className={clsx(
          'grid grid-cols-1 lg:grid-cols-2',
          focus.active ? 'min-h-0 flex-1 gap-3 overflow-y-auto lg:overflow-hidden' : 'gap-5',
        )}
      >
        <EntryColumn
          latestEvent={latestEntryEvent}
          overrideAlert={overrideAlert?.gate === 'exit' ? null : overrideAlert}
          run={entryRun}
          isConnected={isConnected}
          focus={focus.active}
        />
        <ExitColumn
          latestEvent={latestExitEvent}
          overrideAlert={overrideAlert?.gate === 'exit' ? overrideAlert : null}
          paymentConfirmedEvent={paymentConfirmedEvent}
          run={exitRun}
          isConnected={isConnected}
          focus={focus.active}
        />
      </div>
    </div>
  );
}
