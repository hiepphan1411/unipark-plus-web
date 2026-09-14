import { useState, useMemo } from 'react';
import { clsx } from 'clsx';
import { useTranslation } from '@shared/config/i18n';
import { Panel, DataGrid, StatusBadge, Drawer, Icon } from '@shared/ui/layout';
import type { DataGridColumn } from '@shared/ui/layout';
import { useQuery } from '@tanstack/react-query';
import { http } from '@shared/data-access/http.service';
import type { CameraConfig } from '../libs/camera-config.demo';

// ============================================================
// CameraConfigPage — Quản lý cấu hình camera AI
// ============================================================
export function CameraConfigPage() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<CameraConfig | null>(null);

  const { data: configData, isLoading } = useQuery({
    queryKey: ['camera-config'],
    queryFn: () => http.get<any[]>('/vehicle-checkin/camera-config'),
  });

  const DEMO_CAMERAS_CONFIG: CameraConfig[] = (configData || []).map((c: any) => ({
    id: c.id,
    cameraId: c.cameraId,
    ipAddress: c.ipAddress,
    role: c.role,
    status: c.status,
    angleThreshold: c.angleThreshold,
  }));

  const columns = useMemo<DataGridColumn<CameraConfig>[]>(
    () => [
      { key: 'cameraId', header: t('admin.camera.cameraId'), accessor: (r) => r.cameraId, className: 'font-mono font-semibold text-main' },
      { key: 'ipAddress', header: t('admin.camera.ipAddress'), accessor: (r) => r.ipAddress, className: 'font-mono text-muted' },
      {
        key: 'role',
        header: t('admin.camera.role'),
        render: (r) => (
          <StatusBadge tone="neutral">
            {t(`admin.camera.role${r.role.charAt(0).toUpperCase() + r.role.slice(1)}` as 'admin.camera.roleEntry')}
          </StatusBadge>
        ),
      },
      {
        key: 'status',
        header: t('common.status'),
        render: (r) => (
          <StatusBadge tone={r.status === 'online' ? 'success' : 'danger'} dot>
            {r.status === 'online' ? t('admin.camera.online') : t('admin.camera.offline')}
          </StatusBadge>
        ),
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-5">
      {isLoading ? (
        <div className="p-8 text-center text-muted">Loading cameras...</div>
      ) : (
        <Panel>
          <DataGrid
            columns={columns}
            data={DEMO_CAMERAS_CONFIG}
            rowKey={(r) => r.id}
            onRowClick={setSelected}
          />
        </Panel>
      )}

      <Drawer
        open={!!selected}
        title={selected ? `${t('admin.camera.cameraId')} ${selected.cameraId}` : ''}
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="flex flex-col gap-5 animate-fade-in-up">
            <div className="flex flex-col gap-3">
              <div>
                <label className="form-label">{t('admin.camera.role')}</label>
                <select className="input-field cursor-pointer" defaultValue={selected.role}>
                  <option value="entry">{t('admin.camera.roleEntry')}</option>
                  <option value="exit">{t('admin.camera.roleExit')}</option>
                  <option value="surveillance">{t('admin.camera.roleSurveillance')}</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">{t('admin.camera.roiConfig')}</label>
                <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-subtle bg-ink/5">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Icon name="camera" size={32} className="text-muted/40" />
                  </div>
                  {/* Fake ROI overlay */}
                  <div className="absolute inset-4 rounded-lg border-2 border-dashed border-brand bg-brand/10"></div>
                </div>
              </div>
              
              {selected.role === 'surveillance' && (
                <div>
                  <label className="form-label">
                    {t('admin.camera.angleThreshold')} ({selected.angleThreshold}°)
                  </label>
                  <input type="range" min="0" max="45" defaultValue={selected.angleThreshold} className="w-full accent-brand" />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-4">
              <button type="button" className="btn btn-primary" onClick={() => setSelected(null)}>
                <Icon name="save" size={16} strokeWidth={2} />
                {t('admin.camera.saveConfig')}
              </button>
              <button type="button" className="btn btn-secondary">
                <Icon name="play" size={16} strokeWidth={2} />
                {t('admin.camera.testDetection')}
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
