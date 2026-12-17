import { useEffect } from 'react';
import clsx from 'clsx';
import { useNavigate } from 'react-router-dom';
import { useStaffAlertStore, type StaffAlert } from '../store/staff-alert.store';
import { Icon } from './layout';

// Cảnh báo thường tự ẩn; cảnh báo gấp (có người lấy xe đang báo mất) ở lại tới khi bấm tắt
const AUTO_HIDE_MS = 15_000;

export function StaffAlertStack() {
  const alerts = useStaffAlertStore((s) => s.alerts);
  if (alerts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed top-[76px] right-4 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2.5">
      {alerts.map((alert) => (
        <AlertCard key={alert.id} alert={alert} />
      ))}
    </div>
  );
}

function AlertCard({ alert }: { alert: StaffAlert }) {
  const dismiss = useStaffAlertStore((s) => s.dismiss);
  const navigate = useNavigate();

  useEffect(() => {
    if (alert.urgent) return;
    const timer = setTimeout(() => dismiss(alert.id), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [alert, dismiss]);

  return (
    <div
      role="alert"
      className={clsx(
        'pointer-events-auto animate-pill-in rounded-[20px] px-4 py-3.5 shadow-popover',
        alert.urgent ? 'bg-danger text-on-brand' : 'bg-elevated text-main'
      )}
    >
      <div className="flex items-start gap-3">
        <Icon name="alert" size={18} strokeWidth={2.2} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] leading-snug font-semibold">{alert.title}</p>
          {alert.body && (
            <p className={clsx('mt-1 text-[13.5px] leading-snug', alert.urgent ? 'text-on-brand/85' : 'text-muted')}>
              {alert.body}
            </p>
          )}
          {alert.href && (
            <button
              type="button"
              onClick={() => {
                navigate(alert.href!);
                dismiss(alert.id);
              }}
              className={clsx(
                'mt-2.5 h-8 rounded-full px-3.5 text-[13px] font-semibold',
                alert.urgent ? 'bg-on-brand text-danger' : 'bg-ink text-on-ink'
              )}
            >
              Xem ngay
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label="Đóng cảnh báo"
          onClick={() => dismiss(alert.id)}
          className={clsx('shrink-0 rounded-full p-1', alert.urgent ? 'text-on-brand/80 hover:text-on-brand' : 'text-muted hover:text-main')}
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  );
}
