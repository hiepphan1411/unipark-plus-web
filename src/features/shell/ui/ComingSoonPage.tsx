import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';

// ============================================================
// ComingSoonPage - chỗ giữ cho các màn đã có trong điều hướng nhưng Backend
// chưa có endpoint. Mỗi màn khai rõ còn thiếu API nào để không rải số liệu giả
// trong JSX; khi API sẵn sàng thì thay element trong src/app/navigation.tsx.
// ============================================================
interface ComingSoonPageProps {
  icon: IconName;
  /** Việc màn hình này sẽ làm khi hoàn thiện */
  summary: string;
  /** Các endpoint Backend còn thiếu */
  pendingApis: string[];
}

export function ComingSoonPage({ icon, summary, pendingApis }: ComingSoonPageProps) {
  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
      <Panel className="flex flex-col items-start gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">
          <Icon name={icon} size={24} strokeWidth={1.7} />
        </span>
        <p className="text-[15px] leading-relaxed text-body">{summary}</p>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-accent px-3 py-1 text-xs font-semibold text-muted">
          <Icon name="clock" size={13} strokeWidth={2} />
          Đang chờ Backend
        </span>
      </Panel>

      <Panel title="Endpoint còn thiếu" icon="cmd">
        <ul className="flex flex-col gap-2">
          {pendingApis.map((api) => (
            <li
              key={api}
              className="rounded-lg border border-subtle bg-accent px-3 py-2 font-mono text-xs text-body"
            >
              {api}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
