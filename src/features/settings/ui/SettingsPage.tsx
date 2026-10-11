import { clsx } from 'clsx';
import { Panel } from '@shared/ui/layout';
import type { IconName } from '@shared/ui/layout';
import { Switch } from '@shared/ui/Switch';
import { UserRole } from '@shared/models/user.model';
import { useAuthStore } from '@shared/store/auth.store';
import { useLayoutStore, type NavPosition, type TabBarPosition } from '@shared/store/layout.store';
import { AppearancePicker } from './AppearancePicker';
import { BackgroundSettingsPanel } from './BackgroundSettingsPanel';
import { OptionGrid } from './OptionGrid';
import { SystemSettingsPanel } from './SystemSettingsPanel';

const NAV_POSITIONS: { value: NavPosition; label: string; desc: string; icon: IconName }[] = [
  { value: 'left', label: 'Sidebar bên trái', desc: 'Menu chia nhóm cố định bên trái (mặc định).', icon: 'chevronLeft' },
  { value: 'right', label: 'Sidebar bên phải', desc: 'Menu chia nhóm cố định bên phải.', icon: 'chevronRight' },
  { value: 'dock', label: 'Dock nổi', desc: 'Thanh kính dưới đáy, rộng chỗ cho nội dung.', icon: 'cmd' },
];

const POSITIONS: { value: TabBarPosition; label: string; desc: string; icon: IconName }[] = [
  {
    value: 'floating',
    label: 'Thanh nổi phía trên',
    desc: 'Tab xếp ngang đầu trang, tối đa 10 tab, phần dư gom vào nút ⌄.',
    icon: 'cmd',
  },
  {
    value: 'sidebar',
    label: 'Cột dọc',
    desc: 'Tab xếp dọc phía đối diện menu, cuộn được. Màn hình hẹp tự quay về thanh nổi.',
    icon: 'book',
  },
];

// ============================================================
// SettingsPage - giao diện (Liquid Glass / Tối, màu nhấn, hình nền), bố cục của từng người
// + cấu hình hệ thống (Admin)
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
      <Panel title="Giao diện">
        <div className="max-w-[640px]">
          <AppearancePicker />
        </div>
      </Panel>

      <Panel title="Menu điều hướng">
        <OptionGrid options={NAV_POSITIONS} value={navPosition} onChange={setNavPosition} label="Vị trí menu điều hướng" />
        <p className="mt-3 px-1 text-[13px] text-muted">
          Màn hình hẹp hơn 1024px luôn dùng dock nổi. Cột tab (nếu bật) tự đứng phía đối diện menu.
        </p>
      </Panel>

      <BackgroundSettingsPanel />

      <Panel title="Thanh tab">
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-4 rounded-[18px] bg-main/[0.035] px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold tracking-[-.015em] text-main">Hiện thanh tab</span>
              <span className="mt-0.5 block text-[13px] text-muted">
                Tắt để có thêm chỗ cho nội dung. Vẫn chuyển màn bằng menu hoặc Ctrl+K.
              </span>
            </span>
            <Switch checked={showTabBar} onChange={setShowTabBar} label="Hiện thanh tab" />
          </div>

          <div className={clsx('flex flex-col gap-2.5 transition-opacity', !showTabBar && 'pointer-events-none opacity-50')}>
            <span className="px-1 text-[13px] font-medium text-muted">Vị trí thanh tab</span>
            <OptionGrid options={POSITIONS} value={tabBarPosition} onChange={setTabBarPosition} label="Vị trí thanh tab" disabled={!showTabBar} />
          </div>
        </div>
      </Panel>

      {role === UserRole.ADMIN && <SystemSettingsPanel />}
    </div>
  );
}
