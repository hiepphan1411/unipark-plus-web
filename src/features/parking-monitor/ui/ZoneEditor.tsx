import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { Field, Select, TextInput } from '@shared/ui/form/fields';
import { Switch } from '@shared/ui/Switch';
import { Icon, Panel } from '@shared/ui/layout';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime } from '@shared/utils/format.utils';
import { useCameraList, useCameraSnapshot } from '@features/cameras/libs/use-cameras';
import { parkingMonitorService } from '@shared/services/parking-monitor.service';
import type {
  CalibrationPreview,
  DetectorMode,
  MonitorZone,
  ParkingArea,
  Vec2,
  ZoneGrid,
  ZoneSnapshot,
} from '@shared/models/parking-monitor.model';
import { DETECTOR_LABEL } from '../libs/parking-monitor.labels';
import { useParkingConfigMutations } from '../libs/use-parking-monitor';
import { DEFAULT_QUAD, gridIsValid } from '../libs/zone-geometry';
import { draftToRules, rulesToDraft, type RulesDraft } from '../libs/rules-draft';
import { RulesEditor } from './RulesEditor';
import { ZoneCalibrator } from './ZoneCalibrator';
import { ZoneMatrix } from './ZoneMatrix';

interface Draft {
  areaId: string;
  code: string;
  name: string;
  cameraId: string;
  isActive: boolean;
  detector: DetectorMode;
  lengthCm: string;
  depthCm: string;
  vehicleLengthCm: string;
  vehicleWidthCm: string;
  angleGain: string;
  footX: string;
  footY: string;
  grid: ZoneGrid;
  quad: Vec2[];
  rules: RulesDraft;
}

function toDraft(zone: MonitorZone | null, areaId: string): Draft {
  return {
    areaId: zone?.areaId ?? areaId,
    code: zone?.code ?? '',
    name: zone?.name ?? '',
    cameraId: zone?.cameraId ?? '',
    isActive: zone?.isActive ?? true,
    detector: zone?.detector ?? 'auto',
    lengthCm: String(zone?.lengthCm ?? 600),
    depthCm: String(zone?.depthCm ?? 200),
    vehicleLengthCm: String(zone?.vehicleLengthCm ?? 190),
    vehicleWidthCm: String(zone?.vehicleWidthCm ?? 70),
    angleGain: String(zone?.angleGain ?? 1),
    footX: zone?.cameraFootCm ? String(zone.cameraFootCm[0]) : '',
    footY: zone?.cameraFootCm ? String(zone.cameraFootCm[1]) : '',
    grid: zone?.grid ?? { rows: 1, cols: 8, rowGapCm: 0, rowHeadingsDeg: [90], disabledCells: [] },
    quad: zone?.imageQuad ?? DEFAULT_QUAD,
    rules: rulesToDraft(zone?.rules),
  };
}

// Mẫu nhanh: mô hình thu nhỏ (xe 1:12 ~ 16x6 cm, trừ nền) và bãi thật (xe máy ~190x70 cm, YOLO)
const PRESETS = {
  model: { label: 'Mô hình 1:12', vehicleLengthCm: '16', vehicleWidthCm: '6', detector: 'background' as DetectorMode },
  real: { label: 'Bãi thật', vehicleLengthCm: '190', vehicleWidthCm: '70', detector: 'auto' as DetectorMode },
};

const num = (s: string) => Number(s.replace(',', '.'));

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// ============================================================
// ZoneEditor - cấu hình 1 vùng giám sát: camera, kích thước thật, lưới R×C ô ảo, hiệu chỉnh 4 góc
// trên ảnh, ngưỡng, ảnh nền (trừ nền + mốc xê dịch), phân tích thử
// ============================================================
export function ZoneEditor({ zone, areas, defaultAreaId, onSaved, onDeleted }: {
  zone: MonitorZone | null;
  areas: ParkingArea[];
  defaultAreaId: string;
  onSaved: (zone: MonitorZone) => void;
  onDeleted: () => void;
}) {
  const m = useParkingConfigMutations();
  const { data: cameras = [] } = useCameraList();
  const [draft, setDraft] = useState<Draft>(() => toDraft(zone, defaultAreaId));
  const [live, setLive] = useState(false);
  const [checkOn, setCheckOn] = useState(false);
  const [checkSegment, setCheckSegment] = useState<[Vec2, Vec2]>([
    [0.2, 0.85],
    [0.8, 0.85],
  ]);
  const [checkDistance, setCheckDistance] = useState('');
  const [preview, setPreview] = useState<CalibrationPreview | null>(null);
  const [analysis, setAnalysis] = useState<ZoneSnapshot | null>(null);
  const [previewView, setPreviewView] = useState<'overlay' | 'birdseye'>('birdseye');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const snapshot = useCameraSnapshot(draft.cameraId || null, live);

  const isNew = !zone;
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setGrid = (patch: Partial<ZoneGrid>) =>
    setDraft((d) => {
      const grid = { ...d.grid, ...patch };
      grid.rowHeadingsDeg = Array.from({ length: grid.rows }, (_, r) => grid.rowHeadingsDeg[r] ?? 90);
      grid.disabledCells = grid.disabledCells.filter((i) => i < grid.rows * grid.cols);
      return { ...d, grid };
    });

  const surveillanceCams = cameras.filter((c) => c.type === 'surveillance');
  const length = num(draft.lengthCm);
  const depth = num(draft.depthCm);
  const validGrid = gridIsValid(draft.grid, length, depth);
  const valid = draft.code.trim() && draft.name.trim() && draft.areaId && validGrid && num(draft.vehicleLengthCm) > 0 && num(draft.vehicleWidthCm) > 0;
  const quadChanged = useMemo(() => JSON.stringify(zone?.imageQuad ?? null) !== JSON.stringify(draft.quad), [zone, draft.quad]);

  const calibrationPayload = () => ({
    imageQuad: draft.quad,
    lengthCm: length,
    depthCm: depth,
    grid: draft.grid,
    checkSegments: checkOn && num(checkDistance) > 0 ? [{ a: checkSegment[0], b: checkSegment[1], distanceCm: num(checkDistance) }] : [],
  });

  const save = async () => {
    setError(null);
    setSaving(true);
    const payload = {
      areaId: draft.areaId,
      code: draft.code.trim(),
      name: draft.name.trim(),
      cameraId: draft.cameraId || undefined,
      isActive: draft.isActive,
      detector: draft.detector,
      lengthCm: length,
      depthCm: depth,
      grid: draft.grid,
      vehicleLengthCm: num(draft.vehicleLengthCm),
      vehicleWidthCm: num(draft.vehicleWidthCm),
      angleGain: num(draft.angleGain) || 1,
      cameraFootCm: draft.footX !== '' && draft.footY !== '' ? ([num(draft.footX), num(draft.footY)] as Vec2) : null,
      rules: draftToRules(draft.rules),
    };
    try {
      let saved = isNew ? await m.createZone.mutateAsync(payload) : await m.updateZone.mutateAsync({ id: zone.id, payload });
      // 4 góc lưu qua endpoint hiệu chỉnh (cần chụp được ảnh camera) - lỗi camera không làm mất phần đã lưu
      if (draft.cameraId && (quadChanged || !saved.calibratedAt)) {
        try {
          setPreview(await m.saveCalibration.mutateAsync({ id: saved.id, payload: calibrationPayload() }));
          saved = { ...saved, imageQuad: draft.quad, calibratedAt: new Date().toISOString() };
        } catch (err) {
          setError(`Đã lưu cấu hình nhưng chưa lưu được 4 góc: ${resolveApiErrorMessage(err)}`);
        }
      }
      onSaved(saved);
    } catch (err) {
      setError(resolveApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const runPreview = () =>
    zone &&
    m.previewCalibration.mutate(
      { id: zone.id, payload: calibrationPayload() },
      { onSuccess: setPreview, onError: (err) => setError(resolveApiErrorMessage(err)) },
    );

  const runAnalysis = () =>
    zone && m.analyzeNow.mutate(zone.id, { onSuccess: setAnalysis, onError: (err) => setError(resolveApiErrorMessage(err)) });

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <ErrorBanner message={error} />

      <Panel
        title={isNew ? 'Vùng giám sát mới' : `${zone.name} (${zone.code})`}
        subtitle={zone ? (zone.calibratedAt ? `Hiệu chỉnh lúc ${formatDateTime(zone.calibratedAt)}` : 'Chưa hiệu chỉnh 4 góc - chưa giám sát') : undefined}
        aside={
          <div className="flex items-center gap-2">
            {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, ...PRESETS[k] }))}
                className="rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-main hover:bg-main/10"
              >
                {PRESETS[k].label}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Nhà xe" required htmlFor="z-area">
            <Select id="z-area" value={draft.areaId} onChange={(e) => set('areaId', e.target.value)}>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Mã vùng" required htmlFor="z-code">
            <TextInput id="z-code" value={draft.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="Z1" />
          </Field>
          <Field label="Tên vùng" required htmlFor="z-name">
            <TextInput id="z-name" value={draft.name} onChange={(e) => set('name', e.target.value)} placeholder="Dãy sát tường" />
          </Field>
          <Field label="Camera giám sát" htmlFor="z-cam" hint={surveillanceCams.length === 0 ? 'Chưa có camera vai trò Giám sát - thêm ở màn Camera' : undefined}>
            <Select id="z-cam" value={draft.cameraId} onChange={(e) => set('cameraId', e.target.value)} placeholder="Chọn camera">
              {surveillanceCams.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.cameraCode}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Cách tách xe" htmlFor="z-det">
            <Select id="z-det" value={draft.detector} onChange={(e) => set('detector', e.target.value as DetectorMode)}>
              {(Object.keys(DETECTOR_LABEL) as DetectorMode[]).map((d) => (
                <option key={d} value={d}>
                  {DETECTOR_LABEL[d]}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center justify-between gap-3 self-end rounded-[16px] bg-accent px-4 py-2.5 text-[15px] text-main">
            Đang giám sát
            <Switch checked={draft.isActive} onChange={(v) => set('isActive', v)} label="Đang giám sát" />
          </label>
        </div>
      </Panel>

      <Panel title="Kích thước thật và lưới ô ảo" subtitle="Đo bằng thước trên sàn (mô hình thu nhỏ thì nhập cm của mô hình). Hàng 1 là hàng gần camera.">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Chiều dài vùng dọc hàng (cm)" htmlFor="z-len">
            <TextInput id="z-len" type="number" value={draft.lengthCm} onChange={(e) => set('lengthCm', e.target.value)} />
          </Field>
          <Field label="Chiều sâu vùng (cm)" htmlFor="z-dep">
            <TextInput id="z-dep" type="number" value={draft.depthCm} onChange={(e) => set('depthCm', e.target.value)} />
          </Field>
          <Field label="Lối đi giữa 2 hàng (cm)" htmlFor="z-gap">
            <TextInput id="z-gap" type="number" value={String(draft.grid.rowGapCm)} onChange={(e) => setGrid({ rowGapCm: Math.max(0, num(e.target.value) || 0) })} />
          </Field>
          <Field label="Số hàng" htmlFor="z-rows">
            <TextInput id="z-rows" type="number" min={1} max={6} value={String(draft.grid.rows)} onChange={(e) => setGrid({ rows: Math.min(6, Math.max(1, Math.round(num(e.target.value) || 1))) })} />
          </Field>
          <Field label="Số ô mỗi hàng" htmlFor="z-cols">
            <TextInput id="z-cols" type="number" min={1} max={40} value={String(draft.grid.cols)} onChange={(e) => setGrid({ cols: Math.min(40, Math.max(1, Math.round(num(e.target.value) || 1))) })} />
          </Field>
          <Field label="Kích thước xe chuẩn (dài × rộng, cm)" htmlFor="z-vl">
            <div className="flex items-center gap-2">
              <TextInput id="z-vl" type="number" value={draft.vehicleLengthCm} onChange={(e) => set('vehicleLengthCm', e.target.value)} />
              <span className="text-muted">×</span>
              <TextInput aria-label="Rộng" type="number" value={draft.vehicleWidthCm} onChange={(e) => set('vehicleWidthCm', e.target.value)} />
            </div>
          </Field>
          {draft.grid.rowHeadingsDeg.map((deg, r) => (
            <Field key={r} label={`Hướng xe hàng ${r + 1} (°)`} htmlFor={`z-head-${r}`} hint="90 = vuông góc với hàng, 60 = xiên">
              <TextInput
                id={`z-head-${r}`}
                type="number"
                min={0}
                max={179}
                value={String(deg)}
                onChange={(e) => setGrid({ rowHeadingsDeg: draft.grid.rowHeadingsDeg.map((v, i) => (i === r ? num(e.target.value) || 0 : v)) })}
              />
            </Field>
          ))}
          <Field label="Hệ số hiệu chỉnh góc" htmlFor="z-gain" hint="Từ thí nghiệm E1, mặc định 1">
            <TextInput id="z-gain" type="number" step={0.05} value={draft.angleGain} onChange={(e) => set('angleGain', e.target.value)} />
          </Field>
          <Field label="Chân camera trên sàn (x, y cm)" htmlFor="z-fx" hint="Bỏ trống = giữa vùng, lùi sau 1 lần chiều sâu">
            <div className="flex items-center gap-2">
              <TextInput id="z-fx" type="number" value={draft.footX} onChange={(e) => set('footX', e.target.value)} placeholder="x" />
              <TextInput aria-label="y" type="number" value={draft.footY} onChange={(e) => set('footY', e.target.value)} placeholder="y" />
            </div>
          </Field>
        </div>
        {!validGrid && <p className="mt-3 text-[13px] text-warning">Lưới không hợp lệ: kiểm tra số hàng/ô và chiều sâu so với lối đi giữa hàng.</p>}
      </Panel>

      <Panel
        title="Hiệu chỉnh 4 góc trên ảnh"
        subtitle="Kéo 4 điểm trùng 4 góc mặt sàn của vùng: 1-2 là mép gần camera (đuôi xe), 3-4 là mép xa. Bấm vào ô để đánh dấu cấm đậu."
        aside={
          draft.cameraId && (
            <button
              type="button"
              onClick={() => setLive((v) => !v)}
              className={clsx(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors',
                live ? 'bg-danger/12 text-danger' : 'bg-accent text-main hover:bg-main/10',
              )}
            >
              <span className={clsx('h-2 w-2 rounded-full', live ? 'animate-status-pulse bg-danger' : 'bg-faint')} />
              {live ? 'Đang xem trực tiếp' : 'Xem trực tiếp'}
            </button>
          )
        }
      >
        <div className="flex flex-col gap-3">
          <ZoneCalibrator
            imageUrl={snapshot.url}
            quad={draft.quad}
            onQuadChange={(quad) => set('quad', quad)}
            lengthCm={length || 1}
            depthCm={depth || 1}
            grid={validGrid ? draft.grid : { ...draft.grid, rowGapCm: 0 }}
            onToggleCell={(index) =>
              setGrid({
                disabledCells: draft.grid.disabledCells.includes(index)
                  ? draft.grid.disabledCells.filter((i) => i !== index)
                  : [...draft.grid.disabledCells, index],
              })
            }
            checkSegment={checkOn ? checkSegment : null}
            onCheckSegmentChange={setCheckSegment}
          />
          {snapshot.error && <p className="px-1 text-[13px] text-warning">{snapshot.error}</p>}
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-2 text-[14px] text-main">
              <Switch checked={checkOn} onChange={setCheckOn} label="Đo sai số" />
              Đoạn kiểm tra A-B
            </label>
            {checkOn && (
              <Field label="Độ dài thật A-B (cm)" htmlFor="z-check" className="w-48">
                <TextInput id="z-check" type="number" value={checkDistance} onChange={(e) => setCheckDistance(e.target.value)} />
              </Field>
            )}
            <span className="flex-1" />
            <Button variant="neutral" onClick={() => set('quad', zone?.imageQuad ?? DEFAULT_QUAD)} disabled={!quadChanged}>
              Hoàn tác 4 góc
            </Button>
            <Button variant="secondary" onClick={runPreview} disabled={!zone || !draft.cameraId || !validGrid} isLoading={m.previewCalibration.isPending}>
              Xem trước bằng AI
            </Button>
          </div>
          {preview && (
            <div className="flex flex-col gap-2.5 rounded-[20px] bg-accent p-3">
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  size="sm"
                  value={previewView}
                  options={[
                    { value: 'birdseye', label: 'Nhìn từ trên (đã nắn)' },
                    { value: 'overlay', label: 'Ảnh camera' },
                  ]}
                  onChange={setPreviewView}
                />
                {preview.maxErrorCm !== null && (
                  <Chip tone={preview.maxErrorCm < 5 ? 'success' : 'warning'}>
                    Sai số {preview.checks.map((c) => `${c.measuredCm}/${c.distanceCm} cm`).join(', ')}
                  </Chip>
                )}
              </div>
              <img
                src={previewView === 'birdseye' ? preview.birdseyeImage : preview.overlayImage}
                alt="Xem trước hiệu chỉnh"
                className="w-full rounded-[14px] bg-black object-contain"
              />
              <p className="px-1 text-[12.5px] text-muted">Ảnh nhìn từ trên: các ô phải là hình chữ nhật đều, vạch sơn/mép sàn phải thẳng.</p>
            </div>
          )}
        </div>
      </Panel>

      <Panel title="Ngưỡng của vùng" subtitle="Để trống = dùng ngưỡng của nhà xe hoặc mặc định hệ thống (hiện mờ trong ô).">
        <RulesEditor draft={draft.rules} inherited={zone?.effectiveRules} onChange={(rules) => set('rules', rules)} />
      </Panel>

      {zone && (
        <Panel title="Ảnh nền, xê dịch và chạy thử">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1 text-[14px] text-body">
                {zone.referenceCapturedAt ? `Ảnh nền chụp lúc ${formatDateTime(zone.referenceCapturedAt)}` : 'Chưa có ảnh nền'}
                <span className="block text-[13px] text-muted">Chụp khi vùng không có xe - dùng cho cách trừ nền và làm mốc phát hiện camera xê dịch.</span>
              </div>
              <Button variant="secondary" leftIcon={<Icon name="image" size={16} />} onClick={() => m.captureReference.mutate(zone.id, { onError: (e) => setError(resolveApiErrorMessage(e)) })} isLoading={m.captureReference.isPending}>
                Chụp ảnh nền
              </Button>
            </div>
            {zone.hasDriftSuggestion && (
              <div className="flex flex-wrap items-center gap-3 rounded-[16px] bg-warning/12 px-4 py-3">
                <span className="min-w-0 flex-1 text-[14px] font-medium text-warning">
                  Camera bị xê dịch khoảng {Math.round(zone.driftShiftPx ?? 0)} px - đang tạm dừng trừ điểm ở vùng này.
                </span>
                <Button size="sm" onClick={() => m.applyDriftFix.mutate(zone.id)} isLoading={m.applyDriftFix.isPending}>
                  Áp dụng 4 góc đề xuất
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
              <Button leftIcon={<Icon name="scan" size={16} />} onClick={runAnalysis} disabled={!zone.calibratedAt} isLoading={m.analyzeNow.isPending}>
                Phân tích ngay
              </Button>
              <Button
                variant="neutral"
                onClick={() => void parkingMonitorService.exportConfig(zone.id).then((cfg) => download(`zone-${zone.code}.json`, cfg)).catch((e) => setError(resolveApiErrorMessage(e)))}
                disabled={!zone.calibratedAt}
              >
                Xuất cấu hình cho script đánh giá
              </Button>
            </div>
            {analysis && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  <Chip>{analysis.vehicles.length} xe</Chip>
                  <Chip>{analysis.processingMs} ms</Chip>
                  <Chip>{analysis.detector === 'background' ? 'Trừ nền' : analysis.detector === 'yolo' ? 'YOLO-seg' : 'Không tách được xe'}</Chip>
                  {analysis.alerts.map((a) => (
                    <Chip key={a.type} tone="warning">
                      {a.message}
                    </Chip>
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {analysis.overlayImage && <img src={analysis.overlayImage} alt="Kết quả trên ảnh camera" className="w-full rounded-[14px] bg-black" />}
                  {analysis.birdseyeImage && <img src={analysis.birdseyeImage} alt="Kết quả nhìn từ trên" className="w-full rounded-[14px] bg-black" />}
                </div>
                <ZoneMatrix snapshot={analysis} />
              </div>
            )}
          </div>
        </Panel>
      )}

      <div className="flex flex-wrap justify-end gap-2.5">
        {zone && (
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Xoá vùng
          </Button>
        )}
        <Button onClick={() => void save()} disabled={!valid} isLoading={saving}>
          {isNew ? 'Thêm vùng' : quadChanged ? 'Lưu cấu hình và 4 góc' : 'Lưu cấu hình'}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Xoá vùng giám sát"
        tone="danger"
        message={`Xoá vùng ${zone?.name ?? ''}? Vùng đã ghi nhận vi phạm thì chỉ tắt được, không xoá được.`}
        confirmLabel="Xoá"
        isConfirming={m.deleteZone.isPending}
        onConfirm={() =>
          zone &&
          m.deleteZone.mutate(zone.id, {
            onSuccess: () => (setConfirmDelete(false), onDeleted()),
            onError: (e) => (setConfirmDelete(false), setError(resolveApiErrorMessage(e))),
          })
        }
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
