import { useState } from 'react';
import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import { useUserScore } from '../libs/use-reputation-ledger';
import { formatDateTime, formatPoints } from '../libs/reputation.labels';
import { Pager } from '@shared/ui/Pager';

const HISTORY_PAGE_SIZE = 10;

interface UserScorePanelProps {
  userId: number;
  onClose: () => void;
}

// ============================================================
// UserScorePanel - điểm + lịch sử của 1 user (GET /reputation/admin/users/:userId/score)
// ============================================================
export function UserScorePanel({ userId, onClose }: UserScorePanelProps) {
  const [page, setPage] = useState(1);
  const { score, isLoading, errorMessage } = useUserScore(userId, page);

  return (
    <Panel
      title={score ? (score.hoTen ?? score.email) : `Người dùng #${userId}`}
      icon="user"
      aside={
        <button type="button" onClick={onClose} aria-label="Đóng" className="text-muted hover:text-main">
          <Icon name="close" size={16} />
        </button>
      }
    >
      {isLoading && <p className="text-sm text-muted">Đang tải…</p>}
      {errorMessage && <p className="text-sm text-danger">{errorMessage}</p>}

      {score && (
        <div className="flex flex-col gap-4">
          <div className="flex items-end gap-3">
            <span className="text-[34px] font-bold leading-none tracking-[-.02em] text-main">
              {score.diemUyTin}
            </span>
            <span className="mb-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
              {score.nhanTinhTrang}
            </span>
            <span className="mb-1 ml-auto truncate text-xs text-muted">{score.email}</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ['Mức 1', score.viPham.mucNhe],
              ['Mức 2', score.viPham.mucTrungBinh],
              ['Mức 3', score.viPham.mucNghiemTrong],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl bg-accent p-2.5">
                <div className="text-lg font-semibold text-main">{count}</div>
                <div className="text-[11px] text-muted">
                  {label} · {score.soNgayThongKe} ngày
                </div>
              </div>
            ))}
          </div>

          <ul className="flex flex-col divide-y divide-subtle">
            {score.lichSu.items.map((event) => (
              <li key={event.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body">{event.nhanSuKien}</span>
                  <span className="block text-xs text-muted">{formatDateTime(event.thoiGian)}</span>
                </span>
                <span
                  className={clsx(
                    'font-semibold',
                    event.diemAnhHuong >= 0 ? 'text-success' : 'text-danger',
                  )}
                >
                  {formatPoints(event.diemAnhHuong)}
                </span>
                <span className="w-10 text-right text-xs text-muted">{event.diemSauKhi}</span>
              </li>
            ))}
          </ul>

          <Pager
            page={page}
            limit={HISTORY_PAGE_SIZE}
            total={score.lichSu.total}
            onChange={setPage}
          />
        </div>
      )}
    </Panel>
  );
}
