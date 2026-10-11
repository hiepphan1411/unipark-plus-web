import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@shared/ui/Button';
import { Chip } from '@shared/ui/Chip';
import { TextInput } from '@shared/ui/form/fields';
import { ROUTES } from '@shared/constants/api.constants';
import { CAMERA_TYPE } from '@shared/constants/labels.constants';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import type { AdminCamera, CameraType } from '@shared/models/admin.model';
import type { WalkInCamera, WalkInConfig } from '@shared/models/walk-in.model';
import { useCameraList, useCameraMutations } from '@features/cameras/libs/use-cameras';
import { Notice } from './walk-in-parts';

interface CameraRole {
  type: Extract<CameraType, 'face' | 'entry_gate' | 'exit_gate'>;
  label: string;
  defaultCode: string;
  hasStream: boolean;
  hint: string;
  pick: (config: WalkInConfig | null) => WalkInCamera | null;
}

// Luồng khách vãng lai đọc camera theo loại (camera_configs.type) - đúng 3 vai trò dưới đây
const ROLES: CameraRole[] = [
  {
    type: 'face',
    label: 'Khuôn mặt (dùng chung vào + ra)',
    defaultCode: 'FACE_CAM_01',
    hasStream: true,
    hint: 'ESP32-CAM nạp espcam_face.ino: /capture để chụp, :81/stream để xem trực tiếp.',
    pick: (config) => config?.faceCamera ?? null,
  },
  {
    type: 'entry_gate',
    label: 'Biển số cổng vào',
    defaultCode: 'ENTRY_GATE_CAM_01',
    hasStream: false,
    hint: 'ESP32-CAM nạp espcam_congvao.ino.',
    pick: (config) => config?.entryPlateCamera ?? null,
  },
  {
    type: 'exit_gate',
    label: 'Biển số cổng ra',
    defaultCode: 'EXIT_GATE_CAM_01',
    hasStream: false,
    hint: 'Chưa có camera riêng cho cổng ra thì nhập cùng URL với camera biển số cổng vào.',
    pick: (config) => config?.exitPlateCamera ?? null,
  },
];

const WALK_IN_CONFIG_KEY = ['vehicle-checkin', 'walk-in', 'config'];

// ============================================================
// Camera của luồng khách vãng lai, gắn ngay trên màn Khách vãng lai. Admin sửa được (cùng API với
// màn Cấu hình camera - dữ liệu nằm trong bảng camera_configs), bảo vệ chỉ xem.
// ============================================================
export function WalkInCameraSettings({ config, canEdit }: { config: WalkInConfig | null; canEdit: boolean }) {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 flex-1 text-[17px] font-semibold tracking-[-.02em] text-main">Camera của luồng khách vãng lai</h3>
        {canEdit && (
          <Link
            to={ROUTES.CAMERAS}
            className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft"
          >
            Mở màn Cấu hình camera
          </Link>
        )}
      </div>
      {canEdit ? <CameraEditor /> : <CameraView config={config} />}
    </section>
  );
}

function CameraView({ config }: { config: WalkInConfig | null }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {ROLES.map((role) => {
        const camera = role.pick(config);
        return (
          <div key={role.type} className="flex min-w-0 flex-col items-start gap-1.5 rounded-[18px] bg-main/[0.035] p-3.5">
            <Chip tone={CAMERA_TYPE[role.type].tone}>{role.label}</Chip>
            <span className="max-w-full truncate font-mono text-[12.5px] text-body">{camera?.captureUrl ?? 'Chưa cấu hình URL chụp'}</span>
            {role.hasStream && (
              <span className="max-w-full truncate font-mono text-[12.5px] text-muted">{camera?.streamUrl ?? 'Chưa cấu hình URL stream'}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function CameraEditor() {
  const { data: cameras = [], isLoading } = useCameraList();
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {ROLES.map((role) => {
        const ofType = cameras.filter((camera) => camera.type === role.type);
        return (
          <CameraRoleForm
            key={role.type}
            role={role}
            camera={ofType[0] ?? null}
            duplicateCount={ofType.length}
            isLoading={isLoading}
          />
        );
      })}
    </div>
  );
}

function CameraRoleForm({
  role,
  camera,
  duplicateCount,
  isLoading,
}: {
  role: CameraRole;
  camera: AdminCamera | null;
  duplicateCount: number;
  isLoading: boolean;
}) {
  const queryClient = useQueryClient();
  const { create, update } = useCameraMutations();
  const [captureUrl, setCaptureUrl] = useState('');
  const [streamUrl, setStreamUrl] = useState('');

  useEffect(() => {
    setCaptureUrl(camera?.ipCamera ?? '');
    setStreamUrl(camera?.streamUrl ?? '');
  }, [camera?.id, camera?.ipCamera, camera?.streamUrl]);

  const mutation = camera ? update : create;
  const dirty =
    captureUrl.trim() !== (camera?.ipCamera ?? '') ||
    (role.hasStream && streamUrl.trim() !== (camera?.streamUrl ?? ''));

  const save = () => {
    const payload = {
      ipCamera: captureUrl.trim(),
      ...(role.hasStream ? { streamUrl: streamUrl.trim() } : {}),
    };
    // Màn khách vãng lai đọc camera qua /walk-in/config - làm mới để luồng dùng ngay URL mới
    const onSuccess = () => void queryClient.invalidateQueries({ queryKey: WALK_IN_CONFIG_KEY });
    if (camera) {
      update.mutate({ id: camera.id, payload }, { onSuccess });
    } else {
      create.mutate({ cameraCode: role.defaultCode, type: role.type, ...payload }, { onSuccess });
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-[18px] bg-main/[0.035] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={CAMERA_TYPE[role.type].tone}>{role.label}</Chip>
        <span className="font-mono text-[12.5px] text-muted">{camera ? camera.cameraCode : 'Chưa có, lưu để tạo mới'}</span>
      </div>
      <label className="flex flex-col gap-1.5 px-0.5 text-[13px] font-medium text-muted">
        URL chụp ảnh
        <TextInput
          value={captureUrl}
          onChange={(e) => setCaptureUrl(e.target.value)}
          placeholder="http://192.168.1.50/capture"
          disabled={isLoading}
        />
      </label>
      {role.hasStream && (
        <label className="flex flex-col gap-1.5 px-0.5 text-[13px] font-medium text-muted">
          URL xem trực tiếp (stream)
          <TextInput
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            placeholder="http://192.168.1.50:81/stream"
            disabled={isLoading}
          />
        </label>
      )}
      <p className="px-0.5 text-[12.5px] leading-snug text-muted">{role.hint}</p>
      {duplicateCount > 1 && (
        <Notice tone="warning">
          Có {duplicateCount} camera loại này - luồng chỉ dùng 1 camera, nên xoá bớt ở màn Cấu hình camera.
        </Notice>
      )}
      {mutation.isError && <Notice tone="danger">{resolveApiErrorMessage(mutation.error)}</Notice>}
      <div className="flex justify-end">
        <Button type="button" size="sm" onClick={save} isLoading={mutation.isPending} disabled={!dirty || isLoading}>
          {camera ? 'Lưu' : 'Tạo camera'}
        </Button>
      </div>
    </div>
  );
}
