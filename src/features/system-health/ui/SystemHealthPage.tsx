import { Chip, ErrorBanner, type ChipTone } from '@shared/ui/Chip';
import { Panel, ShellButton } from '@shared/ui/layout';
import { formatDateTime } from '@shared/utils/format.utils';
import type { HealthComponent, HealthState } from '@shared/models/system-health.model';
import { useSystemHealth } from '../libs/use-system-health';

const TONE: Record<HealthState, ChipTone> = {
  up: 'success',
  degraded: 'warning',
  down: 'danger',
  unknown: 'neutral',
};

const OVERALL_TEXT: Record<HealthState, string> = {
  up: 'Mọi thành phần đang hoạt động bình thường',
  degraded: 'Có thành phần cần chú ý, cổng vẫn chạy được',
  down: 'Có thành phần quan trọng ngừng hoạt động',
  unknown: 'Chưa có số liệu',
};

const OVERALL_BG: Record<HealthState, string> = {
  up: 'bg-success/10 text-success',
  degraded: 'bg-warning/12 text-warning',
  down: 'bg-danger/10 text-danger',
  unknown: 'bg-accent text-muted',
};

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  return days > 0 ? `${days} ngày ${hours} giờ` : `${hours} giờ ${minutes} phút`;
}

export function SystemHealthPage() {
  const { health, isLoading, isFetching, refetch, errorMessage } = useSystemHealth();

  return (
    <div className="flex flex-col gap-5">
      <ErrorBanner message={errorMessage} />
      {health && (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[18px] px-4 py-3 text-[14.5px] ${OVERALL_BG[health.overall]}`}>
          <span className="font-semibold">{OVERALL_TEXT[health.overall]}</span>
          <span className="text-body">
            Kiểm lúc {formatDateTime(health.checkedAt)}, backend chạy liên tục {formatUptime(health.uptimeSeconds)}
          </span>
        </div>
      )}

      <Panel
        title="Thành phần"
        subtitle="Máy chủ tự kiểm mỗi phút. Hỏng 2 lần liên tiếp thì admin nhận cảnh báo, hoạt động lại thì báo ngay."
        aside={
          <ShellButton icon="refresh" variant="surface" onClick={() => refetch()} disabled={isFetching}>
            Kiểm tra ngay
          </ShellButton>
        }
      >
        {isLoading ? (
          <p className="py-6 text-center text-[14px] text-muted">Đang kiểm tra…</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {health?.components.map((component) => <ComponentCard key={component.key} component={component} />)}
          </div>
        )}
      </Panel>

      <Panel title="Lần đổi trạng thái gần đây" subtitle="Lưu trong nhật ký hệ thống, mới nhất trước.">
        {!health || health.events.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-muted">Chưa có lần đổi trạng thái nào</p>
        ) : (
          <ul className="flex flex-col">
            {health.events.map((event, index) => (
              <li key={`${event.time}-${index}`} className="flex gap-4 border-b border-subtle py-2.5 last:border-0">
                <span className="w-[120px] shrink-0 text-[13.5px] text-muted tabular-nums">{formatDateTime(event.time)}</span>
                <span className="min-w-0 text-[14.5px] text-body">{event.message}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function ComponentCard({ component }: { component: HealthComponent }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[18px] bg-accent px-4 py-3.5">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0 text-[15px] font-semibold text-main">{component.label}</span>
        <Chip tone={TONE[component.state]} dot>
          {component.stateLabel}
        </Chip>
      </div>
      <span className="text-[13.5px] leading-snug text-body">{component.detail}</span>
      <span className="text-[12.5px] text-muted">
        {component.critical ? 'Quan trọng với cổng vào/ra' : 'Không chặn cổng vào/ra'}
        {component.since ? ` | từ ${formatDateTime(component.since)}` : ''}
      </span>
    </div>
  );
}
