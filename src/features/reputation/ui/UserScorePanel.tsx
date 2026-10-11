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
      aside={
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="grid h-[30px] w-[30px] place-items-center rounded-full bg-accent text-muted transition-colors hover:text-main"
        >
          <Icon name="close" size={14} strokeWidth={2.6} />
        </button>
      }
    >
      {isLoading && <p className="text-[14px] text-muted">Đang tải…</p>}
      {errorMessage && <p className="text-[14px] font-medium text-danger">{errorMessage}</p>}

      {score && (
        <div className="flex flex-col gap-4">
          <div className="flex items-end gap-3">
            <span className="text-[40px] leading-none font-bold tracking-[-.035em] text-main tabular-nums">
              {score.diemUyTin}
            </span>
            <span className="mb-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-[12.5px] font-semibold text-brand">
              {score.nhanTinhTrang}
            </span>
            <span className="mb-1 ml-auto truncate text-[13px] text-muted">{score.email}</span>
          </div>

          <div>
            <p className="mb-2 px-1 text-[13px] font-medium text-muted">Vi phạm {score.soNgayThongKe} ngày gần nhất</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ['Mức nhẹ', score.viPham.mucNhe],
                ['Trung bình', score.viPham.mucTrungBinh],
                ['Nghiêm trọng', score.viPham.mucNghiemTrong],
              ].map(([label, count]) => (
                <div key={label} className="rounded-[16px] bg-main/[0.035] px-2 py-3">
                  <div
                    className={clsx(
                      'text-[22px] leading-none font-bold tabular-nums',
                      Number(count) > 0 ? 'text-danger' : 'text-main',
                    )}
                  >
                    {count}
                  </div>
                  <div className="mt-1.5 text-[12px] text-muted">{label}</div>
                </div>
              ))}
            </div>
          </div>

          <ul className="flex flex-col">
            {score.lichSu.items.map((event) => (
              <li key={event.id} className="flex items-center gap-3 border-b border-subtle py-2.5 last:border-0">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-main">{event.nhanSuKien}</span>
                  <span className="mt-0.5 block text-[13px] text-muted tabular-nums">{formatDateTime(event.thoiGian)}</span>
                </span>
                <span
                  className={clsx(
                    'text-[15px] font-semibold tabular-nums',
                    event.diemAnhHuong >= 0 ? 'text-success' : 'text-danger',
                  )}
                >
                  {formatPoints(event.diemAnhHuong)}
                </span>
                <span className="w-10 text-right text-[13px] text-muted tabular-nums" title="Điểm sau sự kiện">
                  {event.diemSauKhi}
                </span>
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
