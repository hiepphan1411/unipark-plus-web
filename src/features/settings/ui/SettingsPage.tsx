import { clsx } from 'clsx';
import { Icon, Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import { useLayoutStore, type TabBarPosition } from '@shared/store/layout.store';
import { ComingSoonPage } from '@features/shell/ui/ComingSoonPage';

const POSITIONS: { value: TabBarPosition; label: string; desc: string; icon: IconName }[] = [
  {
    value: 'floating',
    label: 'Thanh nổi phía trên',
    desc: 'Tab xếp ngang trên đầu trang, tối đa 10 tab, phần dư gom vào nút ⌄.',
    icon: 'cmd',
  },
  {
    value: 'sidebar',
    label: 'Cột bên phải',
    desc: 'Tab xếp dọc ở mép phải, cuộn được - hợp khi mở nhiều màn cùng lúc. Màn hình hẹp tự quay về thanh nổi.',
    icon: 'book',
  },
];

// ============================================================
// SettingsPage - tùy chọn giao diện của từng người + cấu hình hệ thống (Admin)
// ============================================================
export function SettingsPage() {
  const role = useAuthStore((s) => s.user?.role);
  const showTabBar = useLayoutStore((s) => s.showTabBar);
  const tabBarPosition = useLayoutStore((s) => s.tabBarPosition);
  const setShowTabBar = useLayoutStore((s) => s.setShowTabBar);
  const setTabBarPosition = useLayoutStore((s) => s.setTabBarPosition);

  return (
    <div className="flex flex-col gap-5">
      <Panel title="Thanh tab" icon="cmd">
        <div className="flex flex-col gap-5">
          <label className="flex cursor-pointer items-center gap-4">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-main">Hiện thanh tab</span>
              <span className="block text-xs text-muted">
                Tắt để có thêm chỗ cho nội dung. Vẫn chuyển màn bằng menu hoặc Ctrl+K.
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showTabBar}
              onClick={() => setShowTabBar(!showTabBar)}
              className={clsx(
                'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ease-expo',
                'focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:outline-none',
                showTabBar ? 'bg-brand' : 'bg-strong',
              )}
            >
              <span
                className={clsx(
                  'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-surface shadow-card transition-transform duration-300 ease-expo',
                  showTabBar && 'translate-x-5',
                )}
              />
            </button>
          </label>

          <div className={clsx('flex flex-col gap-2.5 transition-opacity', !showTabBar && 'pointer-events-none opacity-50')}>
            <span className="text-sm font-semibold text-main">Vị trí thanh tab</span>
            <div className="grid gap-3 md:grid-cols-2" role="radiogroup" aria-label="Vị trí thanh tab">
              {POSITIONS.map((option) => {
                const active = option.value === tabBarPosition;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={!showTabBar}
                    onClick={() => setTabBarPosition(option.value)}
                    className={clsx(
                      'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 ease-expo',
                      active
                        ? 'border-brand bg-brand-soft'
                        : 'border-subtle bg-accent hover:border-strong hover:bg-surface',
                    )}
                  >
                    <span
                      className={clsx(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-surface',
                        active ? 'border-brand text-brand' : 'border-subtle text-muted',
                      )}
                    >
                      <Icon name={option.icon} size={17} strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-main">{option.label}</span>
                      <span className="block text-xs leading-relaxed text-muted">{option.desc}</span>
                    </span>
                    {active && <Icon name="check" size={16} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Panel>

      {role === UserRole.ADMIN && (
        <ComingSoonPage
          icon="gear"
          summary="Cấu hình hệ thống: giá vé theo loại xe, khung giờ, ngưỡng tin cậy tối thiểu của AI service."
          pendingApis={['GET /config/pricing', 'PATCH /config/pricing', 'PATCH /config/alpr']}
        />
      )}
    </div>
  );
}
