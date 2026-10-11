import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import type { ButtonVariant } from '@shared/ui/Button';
import type { ComplaintAction, StaffComplaintDto } from '@shared/models/reputation.model';
import {
  COMPLAINT_SOURCE_LABELS,
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_STATUS_TONE,
  formatDateTime,
  formatPoints,
} from '../libs/reputation.labels';

interface ComplaintCardProps {
  complaint: StaffComplaintDto;
  actions: ComplaintAction[];
  onAction: (complaint: StaffComplaintDto, action: ComplaintAction) => void;
}

const ACTION_BUTTON: Record<ComplaintAction, { label: string; variant: ButtonVariant }> = {
  accept: { label: 'Chấp nhận', variant: 'primary' },
  'admin-accept': { label: 'Chấp nhận', variant: 'primary' },
  reject: { label: 'Từ chối', variant: 'danger' },
  'admin-reject': { label: 'Từ chối', variant: 'danger' },
  escalate: { label: 'Leo thang Admin', variant: 'neutral' },
};

function EvidenceImage({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="group relative block aspect-video overflow-hidden rounded-[16px] bg-accent"
    >
      <img src={url} alt={label} className="h-full w-full object-cover transition-transform duration-500 ease-expo group-hover:scale-105" />
      <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
        {label}
      </span>
    </a>
  );
}

// ============================================================
// ComplaintCard - 1 khiếu nại: ảnh camera + ảnh người dùng gửi, vi phạm gốc, nội dung, hành động
// ============================================================
export function ComplaintCard({ complaint, actions, onAction }: ComplaintCardProps) {
  const event = complaint.suKienGoc;
  const evidence = event?.anhMinhChung ?? null;

  return (
    <article className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card md:flex-row">
      {(evidence ?? complaint.anhDinhKem) && (
        <div className="grid shrink-0 gap-2 md:w-[220px]">
          {evidence && <EvidenceImage url={evidence} label="Camera" />}
          {complaint.anhDinhKem && <EvidenceImage url={complaint.anhDinhKem} label="Người dùng gửi" />}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 truncate text-[16px] font-semibold tracking-[-.015em] text-main">
            {complaint.hoTenNguoiDung ?? `Người dùng #${complaint.userId}`}
          </span>
          <span
            className={clsx(
              'rounded-full px-[9px] py-[3px] text-[12px] leading-4 font-semibold',
              COMPLAINT_STATUS_TONE[complaint.trangThai],
            )}
          >
            {COMPLAINT_STATUS_LABELS[complaint.trangThai]}
          </span>
          <span className="rounded-full bg-accent px-[9px] py-[3px] text-[12px] leading-4 font-semibold text-muted">
            {COMPLAINT_SOURCE_LABELS[complaint.nguon]}
          </span>
          <span className="ml-auto text-[13px] text-muted tabular-nums">{formatDateTime(complaint.thoiGianGui)}</span>
        </div>

        {event && (
          <div className="flex items-center gap-3 rounded-[14px] bg-main/[0.035] px-3.5 py-2.5">
            <span className="min-w-0 flex-1 truncate text-[15px] text-main">{event.nhanSuKien}</span>
            <span className="text-[15px] font-semibold text-danger tabular-nums">{formatPoints(event.diemAnhHuong)}</span>
            <span className="text-[13px] text-muted tabular-nums">
              {event.diemTruocKhi} → {event.diemSauKhi}
            </span>
          </div>
        )}

        <p className="text-[15px] leading-relaxed text-body">{complaint.lyDoKhieuNai}</p>

        {complaint.ketQua && (
          <p className="border-l-[3px] border-faint pl-3 text-[13px] leading-relaxed text-muted">
            <span className="font-semibold text-body">Kết quả: </span>
            {complaint.ketQua}
            {complaint.thoiGianXuLy && `, lúc ${formatDateTime(complaint.thoiGianXuLy)}`}
          </p>
        )}

        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <Button
                key={action}
                size="sm"
                variant={ACTION_BUTTON[action].variant}
                onClick={() => onAction(complaint, action)}
              >
                {ACTION_BUTTON[action].label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
