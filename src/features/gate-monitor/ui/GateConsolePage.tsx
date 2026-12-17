import { Link } from 'react-router-dom';
import { clsx } from 'clsx';
import { useFocusMode } from '@shared/hooks/use-focus-mode';
import { FocusModeButton } from '@shared/ui/MonitorColumn';
import { useAuthStore } from '@shared/store/auth.store';
import { ROUTES } from '@shared/constants/api.constants';
import { UserRole } from '@shared/models/user.model';
import type { WalkInDirection } from '@shared/models/walk-in.model';
import { useGateConsoleSocket } from '../libs/use-gate-console-socket';
import { useGates } from '../libs/use-gates';
import { missingWalkInCameras, useWalkIn } from '../libs/use-walk-in';
import { EntryColumn } from './EntryColumn';
import { ExitColumn } from './ExitColumn';
import { WalkInColumn } from './WalkInColumn';
import { Notice } from './walk-in-parts';

export function GateConsolePage() {
  const socket = useGateConsoleSocket();
  const walkIn = useWalkIn(socket.beginWalkIn);
  const { gates } = useGates();
  const gate = gates[0] ?? null;
  const focus = useFocusMode();
  const canConfigure = useAuthStore((s) => s.user?.role) === UserRole.ADMIN;
  const missing = walkIn.config ? missingWalkInCameras(walkIn.config) : [];
  const { slots, isConnected, overrideAlert } = socket;

  const walkInColumn = (direction: WalkInDirection) =>
    socket.activeFlow[direction] === 'walk-in' && socket.walkInRuns[direction] ? (
      <WalkInColumn
        direction={direction}
        run={socket.walkInRuns[direction]}
        config={walkIn.config}
        isConnected={isConnected}
        focus={focus.active}
        onCancel={() => walkIn.cancel(direction)}
        onClose={() => socket.showCardFlow(direction)}
      />
    ) : null;

  const walkInProps = (direction: WalkInDirection) => ({
    onWalkIn: () => walkIn.start(direction),
    walkInStarting: walkIn.startingDirection === direction,
  });

  return (
    <div className={clsx('flex flex-col', focus.active ? 'h-full gap-3 p-3' : 'gap-4')}>
      <div className="flex flex-wrap items-center gap-2.5">
        {slots && (
          <span
            title={`${slots.occupiedSlots} xe trong bãi - cùng số với LED ở cổng`}
            className={clsx(
              'flex h-9 items-center gap-1.5 rounded-full px-4 text-[14px] shadow-card',
              slots.availableSlots === 0 ? 'bg-danger text-white' : 'bg-surface text-muted',
            )}
          >
            Chỗ trống
            <strong className={clsx('font-semibold tabular-nums', slots.availableSlots === 0 ? 'text-white' : 'text-main')}>
              {slots.availableSlots}/{slots.totalSlots}
            </strong>
          </span>
        )}
        <span className="flex h-9 items-center gap-2 rounded-full bg-surface px-4 text-[14px] text-muted shadow-card">
          <span className={clsx('h-2 w-2 rounded-full', isConnected ? 'animate-status-pulse bg-success' : 'bg-faint')} />
          <span className={isConnected ? 'font-medium text-main' : undefined}>
            {isConnected ? 'Đang kết nối realtime' : 'Mất kết nối realtime'}
            {gate && `, ${gate.name}`}
          </span>
        </span>
        <FocusModeButton active={focus.active} onToggle={focus.active ? focus.exit : focus.enter} />
      </div>

      {missing.length > 0 && (
        <div className="rounded-2xl bg-elevated shadow-card">
          <Notice tone="warning">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span>
                Chưa cấu hình camera {missing.join(', ')}, lượt khách vãng lai sẽ dừng ở bước chụp ảnh.
                {!canConfigure && ' Báo quản trị viên để cấu hình.'}
              </span>
              {canConfigure && (
                <Link
                  to={ROUTES.CAMERAS}
                  className="rounded-full bg-warning px-3.5 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-85"
                >
                  Đến trang cấu hình
                </Link>
              )}
            </span>
          </Notice>
        </div>
      )}

      {walkIn.errorMessage && <Notice tone="danger">{walkIn.errorMessage}</Notice>}

      <div
        className={clsx(
          'grid grid-cols-1 lg:grid-cols-2',
          focus.active ? 'min-h-0 flex-1 gap-3 overflow-y-auto lg:overflow-hidden' : 'gap-5',
        )}
      >
        {walkInColumn('entry') ?? (
          <EntryColumn
            latestEvent={socket.latestEntryEvent}
            overrideAlert={overrideAlert?.gate === 'exit' ? null : overrideAlert}
            run={socket.entryRun}
            isConnected={isConnected}
            focus={focus.active}
            {...walkInProps('entry')}
            walkInDisabled={slots?.availableSlots === 0}
          />
        )}
        {walkInColumn('exit') ?? (
          <ExitColumn
            latestEvent={socket.latestExitEvent}
            overrideAlert={overrideAlert?.gate === 'exit' ? overrideAlert : null}
            paymentConfirmedEvent={socket.paymentConfirmedEvent}
            run={socket.exitRun}
            isConnected={isConnected}
            focus={focus.active}
            {...walkInProps('exit')}
          />
        )}
      </div>
    </div>
  );
}
