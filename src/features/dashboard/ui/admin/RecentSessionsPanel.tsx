import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Chip } from '@shared/ui/Chip';
import { Panel } from '@shared/ui/layout';
import { PlateTag } from '@shared/ui/PlateTag';
import { ROUTES } from '@shared/constants/api.constants';
import { SESSION_STATUS } from '@shared/constants/labels.constants';
import { lastDays } from '@shared/utils/date-range.utils';
import { formatDateTime } from '@shared/utils/format.utils';
import { useSessionList } from '@features/parking-sessions/libs/use-parking-sessions';

const RECENT_LIMIT = 6;

// ============================================================
// Lượt gửi xe gần đây - nhìn nhanh hoạt động mới nhất ở cổng, chi tiết xem ở màn Lịch sử
// ============================================================
export function RecentSessionsPanel() {
  const [range] = useState(() => lastDays(7));
  const { data, isLoading } = useSessionList({ ...range, page: 1, limit: RECENT_LIMIT });
  const sessions = data?.items ?? [];

  return (
    <Panel
      title="Lượt gửi xe gần đây"
      aside={
        <Link
          to={ROUTES.PARKING_SESSIONS}
          className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft"
        >
          Xem tất cả
        </Link>
      }
    >
      {sessions.length === 0 ? (
        <p className="py-8 text-center text-[15px] text-muted">{isLoading ? 'Đang tải…' : 'Chưa có lượt gửi xe trong 7 ngày qua.'}</p>
      ) : (
        <ul className="-mx-1 flex flex-col">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center gap-3 border-b border-subtle px-1 py-2.5 last:border-0">
              <span className="min-w-0 flex-1">
                <PlateTag plate={session.entryPlate} size="sm" />
                <span className="mt-1 block truncate text-[13px] text-muted">
                  {session.user ? (session.user.fullName ?? session.user.email) : 'Khách vãng lai'}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <Chip tone={SESSION_STATUS[session.status].tone} dot>
                  {SESSION_STATUS[session.status].label}
                </Chip>
                <span className="text-[12.5px] text-muted tabular-nums">{formatDateTime(session.entryTime)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
