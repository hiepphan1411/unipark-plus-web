import { Icon } from './Icon';
import type { IconName } from './icon-paths';

// ============================================================
// EmptyState — trạng thái rỗng cho DataGrid / Panel
// ============================================================
interface EmptyStateProps {
  icon?: IconName;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon = 'search', title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center animate-fade-in-up">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-accent text-muted">
        <Icon name={icon} size={28} strokeWidth={1.4} />
      </span>
      <h3 className="text-sm font-semibold text-main">{title}</h3>
      {description && <p className="max-w-[36ch] text-xs leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
