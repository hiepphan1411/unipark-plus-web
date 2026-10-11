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
      <Panel className="flex flex-col items-start gap-4 p-6">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
          <Icon name={icon} size={26} strokeWidth={1.8} />
        </span>
        <p className="max-w-[560px] text-[17px] leading-relaxed tracking-[-.015em] text-main">{summary}</p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1 text-[12.5px] font-semibold text-warning">
          <Icon name="clock" size={14} strokeWidth={2.2} />
          Đang chờ Backend
        </span>
      </Panel>

      <Panel title="Endpoint còn thiếu">
        <ul className="flex flex-col gap-2">
          {pendingApis.map((api) => (
            <li key={api} className="rounded-[12px] bg-accent px-3.5 py-2.5 font-mono text-[12.5px] break-all text-body">
              {api}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
