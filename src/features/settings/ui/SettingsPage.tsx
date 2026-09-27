import { clsx } from 'clsx';
import { Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import { useLayoutStore, type NavPosition, type TabBarPosition } from '@shared/store/layout.store';
import { BackgroundSettingsPanel } from './BackgroundSettingsPanel';
import { OptionGrid } from './OptionGrid';
import { SystemSettingsPanel } from './SystemSettingsPanel';

const NAV_POSITIONS: { value: NavPosition; label: string; desc: string; icon: IconName }[] = [
  { value: 'left', label: 'Sidebar bên trái', desc: 'Menu dạng cây thư mục cố định bên trái (mặc định).', icon: 'chevronLeft' },
  { value: 'right', label: 'Sidebar bên phải', desc: 'Menu dạng cây thư mục cố định bên phải.', icon: 'chevronRight' },
  { value: 'dock', label: 'Dock nổi (pill)', desc: 'Thanh nổi dưới đáy, mỗi nhóm là 1 thư mục bấm để mở - rộng chỗ cho nội dung.', icon: 'cmd' },
];

const POSITIONS: { value: TabBarPosition; label: string; desc: string; icon: IconName }[] = [
  {
    value: 'floating',
    label: 'Thanh nổi phía trên',
    desc: 'Tab xếp ngang trên đầu trang, tối đa 10 tab, phần dư gom vào nút ⌄.',
    icon: 'cmd',
  },
  {
    value: 'sidebar',
    label: 'Cột dọc',
    desc: 'Tab xếp dọc phía đối diện menu, cuộn được - hợp khi mở nhiều màn cùng lúc. Màn hình hẹp tự quay về thanh nổi.',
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
  const navPosition = useLayoutStore((s) => s.navPosition);
  const setNavPosition = useLayoutStore((s) => s.setNavPosition);

  return (
    <div className="flex flex-col gap-5">
      <Panel title="Menu điều hướng" icon="home">
        <OptionGrid options={NAV_POSITIONS} value={navPosition} onChange={setNavPosition} label="Vị trí menu điều hướng" />
        <p className="mt-3 text-xs text-muted">Màn hình hẹp hơn 1024px luôn dùng dock nổi. Cột tab (nếu bật) tự đứng phía đối diện menu.</p>
      </Panel>

      <BackgroundSettingsPanel />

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
            <OptionGrid options={POSITIONS} value={tabBarPosition} onChange={setTabBarPosition} label="Vị trí thanh tab" disabled={!showTabBar} />
          </div>
        </div>
      </Panel>

      {role === UserRole.ADMIN && <SystemSettingsPanel />}
    </div>
  );
}
