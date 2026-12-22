import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Field, Select, TextInput } from '@shared/ui/form/fields';
import { Icon, Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { CAMERA_TYPE } from '@shared/constants/labels.constants';
import type { AdminCamera, CameraType, RoiPoint } from '@shared/models/admin.model';
import { useCameraList, useCameraMutations, useCameraSnapshot } from '../libs/use-cameras';
import { CameraScanPanel } from './CameraScanPanel';
import { RoiEditor } from './RoiEditor';

interface FormState {
  cameraCode: string;
  type: CameraType;
  gateId: string;
  ipCamera: string;
  streamUrl: string;
  deviceName: string;
  angleThreshold: string;
  roi: RoiPoint[];
}

const EMPTY: FormState = {
  cameraCode: '',
  type: 'entry_gate',
  gateId: '',
  ipCamera: '',
  streamUrl: '',
  deviceName: '',
  angleThreshold: '',
  roi: [],
};

function toForm(camera: AdminCamera): FormState {
  return {
    cameraCode: camera.cameraCode,
    type: camera.type,
    gateId: camera.gateId ?? '',
    ipCamera: camera.ipCamera ?? '',
    streamUrl: camera.streamUrl ?? '',
    deviceName: camera.deviceName ?? '',
    angleThreshold: camera.angleThreshold === null ? '' : String(camera.angleThreshold),
    roi: camera.roi,
  };
}

export function CamerasPage() {
  const { data: cameras = [], isLoading, isError, error } = useCameraList();
  const { create, update, remove, scan } = useCameraMutations();
  const [selectedId, setSelectedId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [live, setLive] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selected = cameras.find((c) => c.id === selectedId) ?? null;
  const isNew = selectedId === 'new';
  const snapshot = useCameraSnapshot(selected?.ipCamera ? selected.id : null, live, selected?.ipCamera);

  // Mặc định chọn camera đầu tiên
  useEffect(() => {
    if (selectedId === null && cameras.length > 0) setSelectedId(cameras[0].id);
  }, [cameras, selectedId]);

  useEffect(() => {
    if (isNew) setForm(EMPTY);
    else if (selected) setForm(toForm(selected));
    setLive(false);
    create.reset();
    update.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, selected?.updatedAt]);

  const angle = form.angleThreshold === '' ? undefined : Number(form.angleThreshold);
  const valid = form.cameraCode.trim() && (angle === undefined || (angle >= 0 && angle <= 90)) && (form.roi.length === 0 || form.roi.length >= 3);
  const dirty = isNew || (selected && JSON.stringify(toForm(selected)) !== JSON.stringify(form));
  const mutation = isNew ? create : update;
  // Camera khuôn mặt chỉ chụp chân dung khách vãng lai - không có ROI/ngưỡng góc đậu lệch
  const isFace = form.type === 'face';

  const save = () => {
    const payload = {
      cameraCode: form.cameraCode.trim(),
      type: form.type,
      gateId: form.gateId.trim(),
      ipCamera: form.ipCamera.trim(),
      streamUrl: form.streamUrl.trim(),
      deviceName: form.deviceName.trim(),
      angleThreshold: angle,
      roi: form.roi,
    };
    if (isNew) create.mutate(payload, { onSuccess: (saved) => setSelectedId(saved.id) });
    else if (selected) update.mutate({ id: selected.id, payload });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <Button leftIcon={<Icon name="plus" size={16} />} onClick={() => setSelectedId('new')} fullWidth>
          Thêm camera
        </Button>
        <CameraScanPanel
          result={scan.data ?? null}
          error={scan.isError ? resolveApiErrorMessage(scan.error) : null}
          isScanning={scan.isPending}
          // Quét xong form nạp lại từ server, phần đang sửa dở sẽ mất
          blocked={Boolean(dirty)}
          onScan={() => scan.mutate()}
        />
        <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />
        {isLoading && <p className="px-1 text-[14px] text-muted">Đang tải…</p>}
        <ul className="flex flex-col gap-2">
          {cameras.map((camera) => (
            <li key={camera.id}>
              <button
                type="button"
                onClick={() => setSelectedId(camera.id)}
                className={clsx(
                  'flex w-full flex-col gap-1.5 rounded-[20px] border-2 bg-surface px-4 py-3 text-left shadow-card',
                  'transition-[border-color,transform] duration-200 ease-expo active:scale-[.985]',
                  camera.id === selectedId ? 'border-brand' : 'border-transparent hover:border-subtle',
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-[15px] font-semibold text-main">{camera.cameraCode}</span>
                  <Chip tone={CAMERA_TYPE[camera.type].tone}>{CAMERA_TYPE[camera.type].label}</Chip>
                </span>
                <span className="truncate text-[13px] text-muted">{camera.ipCamera ?? 'Chưa có URL chụp ảnh'}</span>
                {camera.deviceName && <span className="truncate font-mono text-[12.5px] text-muted">{camera.deviceName}</span>}
                <span className="flex gap-3 text-[12.5px] text-muted">
                  <span className={camera.roi.length >= 3 ? undefined : 'text-warning'}>
                    {camera.roi.length >= 3 ? `ROI ${camera.roi.length} điểm` : 'Chưa vẽ ROI'}
                  </span>
                  <span className="tabular-nums">{camera.violationCount} vi phạm</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {selectedId && (isNew || selected) ? (
        <Panel
          title={isNew ? 'Camera mới' : `Cấu hình ${selected?.cameraCode}`}
          aside={
            !isNew && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/10"
              >
                Xóa camera
              </button>
            )
          }
        >
          <div className="flex flex-col gap-5">
            <ErrorBanner
              message={mutation.isError ? resolveApiErrorMessage(mutation.error) : remove.isError ? resolveApiErrorMessage(remove.error) : null}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Mã camera" required htmlFor="cam-code">
                <TextInput id="cam-code" value={form.cameraCode} onChange={(e) => setForm({ ...form, cameraCode: e.target.value.toUpperCase() })} placeholder="CAM-IN-01" />
              </Field>
              <Field label="Vai trò" required htmlFor="cam-type">
                <Select id="cam-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CameraType })}>
                  {(Object.keys(CAMERA_TYPE) as CameraType[]).map((t) => (
                    <option key={t} value={t}>
                      {CAMERA_TYPE[t].label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Tên thiết bị (device name)"
                htmlFor="cam-device"
                hint="Tên hiện trong Mobile Hotspot của laptop. Có tên này thì nút Quét IP tự điền hai URL bên dưới"
                className="md:col-span-2"
              >
                <TextInput
                  id="cam-device"
                  list="cam-device-options"
                  value={form.deviceName}
                  onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
                  placeholder="esp32-E4A8F0"
                />
                <datalist id="cam-device-options">
                  {scan.data?.devices.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.ip}
                    </option>
                  ))}
                </datalist>
              </Field>
              <Field label="URL chụp ảnh" htmlFor="cam-ip" hint="Endpoint trả ảnh JPEG, vd http://192.168.1.101/capture" className="md:col-span-2">
                <TextInput id="cam-ip" value={form.ipCamera} onChange={(e) => setForm({ ...form, ipCamera: e.target.value })} placeholder="http://192.168.1.101/capture" />
              </Field>
              {(isFace || form.type === 'surveillance') && (
                <Field
                  label="URL xem trực tiếp (stream)"
                  htmlFor="cam-stream"
                  hint="MJPEG để màn Khách vãng lai hiện hình trực tiếp, vd http://192.168.1.50:81/stream"
                  className="md:col-span-2"
                >
                  <TextInput
                    id="cam-stream"
                    value={form.streamUrl}
                    onChange={(e) => setForm({ ...form, streamUrl: e.target.value })}
                    placeholder="http://192.168.1.50:81/stream"
                  />
                </Field>
              )}
              <Field label="Mã cổng / khu vực" htmlFor="cam-gate">
                <TextInput id="cam-gate" value={form.gateId} onChange={(e) => setForm({ ...form, gateId: e.target.value })} placeholder="GATE-A" />
              </Field>
              {!isFace && (
              <Field label="Ngưỡng góc lệch" htmlFor="cam-angle" hint="Xe lệch quá ngưỡng này bị coi là đậu lệch (0-90°)">
                <div className="flex items-center gap-3">
                  <input
                    id="cam-angle"
                    type="range"
                    min={0}
                    max={90}
                    value={form.angleThreshold === '' ? 0 : Number(form.angleThreshold)}
                    onChange={(e) => setForm({ ...form, angleThreshold: e.target.value })}
                    className="flex-1 accent-brand"
                  />
                  <span className="w-12 text-right text-[15px] font-semibold text-main tabular-nums">
                    {form.angleThreshold === '' ? '–' : `${form.angleThreshold}°`}
                  </span>
                </div>
              </Field>
              )}
            </div>

            {isFace ? (
              <section className="flex flex-col gap-2.5">
                <h3 className="px-1 text-[13px] font-medium text-muted">Xem trực tiếp</h3>
                {form.streamUrl.trim() ? (
                  <img
                    src={form.streamUrl.trim()}
                    alt={`Camera ${form.cameraCode}`}
                    className="max-h-80 w-full rounded-[18px] bg-black object-contain"
                  />
                ) : (
                  <p className="px-1 text-[13px] text-muted">Nhập URL stream để xem hình trực tiếp từ ESP32-CAM.</p>
                )}
              </section>
            ) : (
            <section className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="flex-1 px-1 text-[13px] font-medium text-muted">Vùng nhận diện (ROI)</h3>
                {!isNew && selected?.ipCamera && (
                  <button
                    type="button"
                    onClick={() => setLive((v) => !v)}
                    className={clsx(
                      'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors',
                      live ? 'bg-danger/12 text-danger' : 'bg-accent text-main hover:bg-main/10',
                    )}
                  >
                    <span className={clsx('h-2 w-2 rounded-full', live ? 'animate-status-pulse bg-danger' : 'bg-faint')} />
                    {live ? 'Đang phát trực tiếp' : 'Xem trực tiếp'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setForm({ ...form, roi: form.roi.slice(0, -1) })}
                  disabled={form.roi.length === 0}
                  className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft disabled:text-faint disabled:hover:bg-transparent"
                >
                  Hoàn tác điểm
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, roi: [] })}
                  disabled={form.roi.length === 0}
                  className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/10 disabled:text-faint disabled:hover:bg-transparent"
                >
                  Xóa ROI
                </button>
              </div>
              <RoiEditor imageUrl={snapshot.url} points={form.roi} onChange={(roi) => setForm({ ...form, roi })} />
              <p className="px-1 text-[13px] leading-snug text-muted">
                {snapshot.error
                  ? `${snapshot.error} - vẫn vẽ được ROI, lưu lại rồi thử lại sau.`
                  : 'Bấm vào ảnh để thêm điểm (tối thiểu 3), kéo để chỉnh, chuột phải vào điểm để xóa.'}
                {form.roi.length > 0 && form.roi.length < 3 && <span className="text-warning"> Cần thêm {3 - form.roi.length} điểm.</span>}
              </p>
            </section>
            )}

            <div className="flex justify-end gap-2.5 border-t border-subtle pt-4">
              {!isNew && selected && (
                <Button variant="neutral" onClick={() => setForm(toForm(selected))} disabled={!dirty || mutation.isPending}>
                  Hoàn tác
                </Button>
              )}
              <Button onClick={save} isLoading={mutation.isPending} disabled={!valid || !dirty}>
                {isNew ? 'Thêm camera' : 'Lưu cấu hình'}
              </Button>
            </div>
          </div>
        </Panel>
      ) : (
        !isLoading && (
          <Panel>
            <p className="py-12 text-center text-[15px] text-muted">Chưa có camera nào. Bấm "Thêm camera" để khai báo.</p>
          </Panel>
        )
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Xóa camera"
        tone="danger"
        message={`Xóa camera ${selected?.cameraCode ?? ''}? Camera đã ghi nhận vi phạm trong sổ uy tín sẽ không xóa được.`}
        confirmLabel="Xóa"
        isConfirming={remove.isPending}
        onConfirm={() =>
          selected &&
          remove.mutate(selected.id, {
            onSuccess: () => (setConfirmDelete(false), setSelectedId(null)),
            onError: () => setConfirmDelete(false),
          })
        }
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
