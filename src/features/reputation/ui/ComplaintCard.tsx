import { clsx } from 'clsx';
import { Icon } from '@shared/ui/layout';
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

const ACTION_BUTTON: Record<ComplaintAction, { label: string; className: string }> = {
  accept: { label: 'Chấp nhận', className: 'bg-brand text-on-ink hover:bg-brand-dark' },
  'admin-accept': { label: 'Chấp nhận', className: 'bg-brand text-on-ink hover:bg-brand-dark' },
  reject: { label: 'Từ chối', className: 'bg-danger/10 text-danger hover:bg-danger/20' },
  'admin-reject': { label: 'Từ chối', className: 'bg-danger/10 text-danger hover:bg-danger/20' },
  escalate: { label: 'Leo thang Admin', className: 'border border-subtle text-body hover:border-strong' },
};

function EvidenceImage({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="group relative block aspect-video overflow-hidden rounded-xl border border-subtle bg-accent"
    >
      <img src={url} alt={label} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-ink/70 px-1.5 py-0.5 text-[10px] font-semibold text-on-ink">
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
    <article className="flex flex-col gap-4 rounded-2xl border border-subtle bg-surface p-4 shadow-card md:flex-row">
      {(evidence ?? complaint.anhDinhKem) && (
        <div className="grid shrink-0 gap-2 md:w-[220px]">
          {evidence && <EvidenceImage url={evidence} label="Camera" />}
          {complaint.anhDinhKem && <EvidenceImage url={complaint.anhDinhKem} label="Người dùng gửi" />}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 truncate text-sm font-semibold text-main">
            {complaint.hoTenNguoiDung ?? `Người dùng #${complaint.userId}`}
          </span>
          <span
            className={clsx(
              'rounded-full px-2 py-0.5 text-[11px] font-semibold',
              COMPLAINT_STATUS_TONE[complaint.trangThai],
            )}
          >
            {COMPLAINT_STATUS_LABELS[complaint.trangThai]}
          </span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-muted">
            {COMPLAINT_SOURCE_LABELS[complaint.nguon]}
          </span>
          <span className="ml-auto text-xs text-muted">{formatDateTime(complaint.thoiGianGui)}</span>
        </div>

        {event && (
          <div className="flex items-center gap-2.5 rounded-xl bg-accent px-3 py-2 text-sm">
            <Icon name="shield" size={15} className="shrink-0 text-warning" />
            <span className="min-w-0 flex-1 truncate text-body">{event.nhanSuKien}</span>
            <span className="font-semibold text-danger">{formatPoints(event.diemAnhHuong)}</span>
            <span className="text-xs text-muted">
              {event.diemTruocKhi} → {event.diemSauKhi}
            </span>
          </div>
        )}

        <p className="text-sm leading-relaxed text-body">{complaint.lyDoKhieuNai}</p>

        {complaint.ketQua && (
          <p className="border-l-2 border-strong pl-3 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-body">Kết quả: </span>
            {complaint.ketQua}
            {complaint.thoiGianXuLy && ` · ${formatDateTime(complaint.thoiGianXuLy)}`}
          </p>
        )}

        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <button
                key={action}
                type="button"
                onClick={() => onAction(complaint, action)}
                className={clsx(
                  'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150',
                  ACTION_BUTTON[action].className,
                )}
              >
                {ACTION_BUTTON[action].label}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
