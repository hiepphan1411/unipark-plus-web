import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@shared/ui/Button';
import { Chip, ErrorBanner, SegmentedControl } from '@shared/ui/Chip';
import { Field, TextInput, Textarea } from '@shared/ui/form/fields';
import { Group, InfoRow, Section } from '@shared/ui/Group';
import { Drawer } from '@shared/ui/Overlay';
import { PlateTag } from '@shared/ui/PlateTag';
import { resolveApiErrorMessage } from '@shared/utils/api-error.utils';
import { formatDateTime as time } from '@shared/utils/format.utils';
import type { ParkingViolationDetail } from '@shared/models/parking-monitor.model';
import { awaitsPenalty, VIOLATION_REASON, violationStatus } from '../libs/parking-monitor.labels';
import { useParkingViolation, useReviewViolation } from '../libs/use-parking-monitor';

const pct = (v: number) => `${Math.round(v * 100)}%`;

function Countdown({ deadline }: { deadline: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, new Date(deadline).getTime() - now);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return (
    <span className={clsx('font-semibold tabular-nums', left < 60_000 ? 'text-danger' : 'text-warning')}>
      {left === 0 ? 'Đã hết hạn' : `Còn ${m}:${String(s).padStart(2, '0')}`}
    </span>
  );
}

const IMAGE_TABS = [
  { value: 'evidence', label: 'Lúc phát hiện' },
  { value: 'birdseye', label: 'Nhìn từ trên' },
  { value: 'final', label: 'Lúc hết hạn' },
  { value: 'plate', label: 'Biển số' },
] as const;
type ImageTab = (typeof IMAGE_TABS)[number]['value'];

function imageOf(v: ParkingViolationDetail, tab: ImageTab): string | null {
  return { evidence: v.evidenceImage, birdseye: v.evidenceBirdseye, final: v.finalImage, plate: v.plateImage }[tab];
}

export function ViolationDrawer({ violationId, onClose }: { violationId: string | null; onClose: () => void }) {
  const { data: v, isLoading, error } = useParkingViolation(violationId);
  const review = useReviewViolation();
  const [tab, setTab] = useState<ImageTab>('evidence');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    setTab('evidence');
    setSessionId(null);
    setUserId('');
    setNote('');
    review.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [violationId]);

  const canPenalize = v && awaitsPenalty(v);
  const canAssign = v && !canPenalize && (v.status === 'PENDING_REVIEW' || v.status === 'UNIDENTIFIED');
  const canDismiss = v && (canPenalize || canAssign || v.status === 'WARNED');
  const tabs = v ? IMAGE_TABS.filter((t) => imageOf(v, t.value)) : [];
  const image = v ? imageOf(v, tab) : null;

  const assign = () => {
    if (!v) return;
    review.mutate({
      id: v.id,
      payload: sessionId
        ? { action: 'ASSIGN', sessionId, note: note || undefined }
        : { action: 'ASSIGN', userId: Number(userId), note: note || undefined },
    });
  };

  return (
    <Drawer
      open={!!violationId}
      onClose={onClose}
      width="lg"
      title={v?.summary ? v.summary.charAt(0).toUpperCase() + v.summary.slice(1) : 'Vi phạm đậu xe'}
      subtitle={v ? `${v.areaName} - ${v.zoneName}${v.cellLabel ? `, ${v.cellLabel}` : ''}` : undefined}
      footer={
        v &&
        (canAssign || canDismiss) && (
          <>
            {canDismiss && (
              <Button variant="danger" onClick={() => review.mutate({ id: v.id, payload: { action: 'DISMISS', note: note || undefined } })} isLoading={review.isPending && review.variables?.payload.action === 'DISMISS'}>
                Bỏ qua vi phạm
              </Button>
            )}
            {canAssign && (
              <Button onClick={assign} disabled={!sessionId && !(Number(userId) > 0)} isLoading={review.isPending && review.variables?.payload.action === 'ASSIGN'}>
                Xác nhận chủ xe & cảnh báo
              </Button>
            )}
            {canPenalize && (
              <Button onClick={() => review.mutate({ id: v.id, payload: { action: 'PENALIZE', note: note || undefined } })} isLoading={review.isPending && review.variables?.payload.action === 'PENALIZE'}>
                {v.points ? `Xác nhận trừ ${Math.abs(v.points)} điểm` : 'Xác nhận trừ điểm'}
              </Button>
            )}
          </>
        )
      }
    >
      <div className="flex flex-col gap-5">
        <ErrorBanner message={error ? resolveApiErrorMessage(error) : review.isError ? resolveApiErrorMessage(review.error) : null} />
        {isLoading && <p className="text-[14px] text-muted">Đang tải…</p>}
        {v && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Chip tone={violationStatus(v).tone}>{violationStatus(v).label}</Chip>
              {v.reason && <Chip>{VIOLATION_REASON[v.reason]}</Chip>}
              {v.level && <Chip tone="danger">Mức {v.level}{v.points ? `, ${v.points} điểm` : ''}</Chip>}
              {v.forced && <Chip tone="info">Bị xe bên cạnh ép</Chip>}
              {v.status === 'WARNED' && v.deadlineAt && <Countdown deadline={v.deadlineAt} />}
            </div>

            {tabs.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <SegmentedControl size="sm" value={tab} options={tabs.map((t) => ({ value: t.value, label: t.label }))} onChange={setTab} />
                {image && <img src={image} alt="Ảnh minh chứng" className="w-full rounded-[18px] bg-black object-contain" />}
              </section>
            )}

            <Section title="Chủ xe">
              <Group>
                <InfoRow label="Biển số" value={v.plateText ? <PlateTag plate={v.plateText} size="sm" /> : 'Chưa đọc được'} />
                <InfoRow label="Người dùng" value={v.userName ?? (v.userId ? `#${v.userId}` : 'Chưa xác định')} />
                <InfoRow label="Độ tin cậy định danh" value={v.identifyConfidence !== null ? pct(v.identifyConfidence) : '–'} />
              </Group>
            </Section>

            {v.detected && (
              <Section title="Số đo lúc phát hiện">
                <Group>
                  <InfoRow label="Góc lệch" value={`${v.detected.dTheta.toFixed(1)}° (${v.detected.signedDev >= 0 ? 'ngược' : 'cùng'} chiều kim đồng hồ)`} />
                  <InfoRow label="Lệch ngang" value={`${pct(v.detected.lateral)} nửa ô`} />
                  <InfoRow label="Tràn ngoài ô" value={pct(v.detected.outside)} />
                  <InfoRow label="Chiếm ô bên cạnh" value={pct(v.detected.neighbor)} />
                  <InfoRow label="Lấn lối đi" value={pct(v.detected.aisle)} />
                  <InfoRow label="PDI" value={v.detected.pdi.toFixed(2)} valueClassName="font-semibold text-main" />
                  {v.finalPdi !== null && <InfoRow label="PDI chốt (trung vị)" value={v.finalPdi.toFixed(2)} valueClassName="font-semibold text-main" />}
                </Group>
              </Section>
            )}

            <Section title="Thời gian">
              <Group>
                <InfoRow label="Phát hiện" value={time(v.detectedAt)} />
                <InfoRow label="Hạn chỉnh xe" value={time(v.deadlineAt)} />
                <InfoRow label="Kết thúc" value={time(v.resolvedAt)} />
              </Group>
            </Section>

            {v.note && <p className="rounded-2xl bg-accent px-4 py-3 text-[14px] text-body">{v.note}</p>}

            {canAssign && (
              <Section title="Xác định chủ xe">
                <div className="flex flex-col gap-2">
                  {v.candidates.length === 0 && <p className="px-1 text-[13.5px] text-muted">Không có ứng viên - nhập mã người dùng bên dưới.</p>}
                  {v.candidates.map((c) => (
                    <button
                      key={c.sessionId}
                      type="button"
                      disabled={c.userId === null}
                      onClick={() => setSessionId(c.sessionId === sessionId ? null : c.sessionId)}
                      className={clsx(
                        'flex items-center gap-3 rounded-[16px] border-2 bg-surface px-4 py-2.5 text-left transition-colors',
                        c.sessionId === sessionId ? 'border-brand' : 'border-transparent hover:border-subtle',
                        c.userId === null && 'opacity-50',
                      )}
                    >
                      <PlateTag plate={c.plate} size="sm" />
                      <span className="min-w-0 flex-1 text-[13px] text-muted">
                        Vào lúc {time(c.entryTime)}
                        {c.userId === null && ', khách vãng lai'}
                      </span>
                      <span className="text-[14px] font-semibold text-main tabular-nums">{pct(c.score)}</span>
                    </button>
                  ))}
                  <div className="grid gap-3 md:grid-cols-2">
                    <Field label="Hoặc mã người dùng" htmlFor="pv-user">
                      <TextInput id="pv-user" inputMode="numeric" value={userId} onChange={(e) => (setUserId(e.target.value.replace(/\D/g, '')), setSessionId(null))} placeholder="vd 42" />
                    </Field>
                  </div>
                </div>
              </Section>
            )}

            {(canAssign || canDismiss) && (
              <Field label="Ghi chú" htmlFor="pv-note">
                <Textarea id="pv-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="vd Đã nhắc tại chỗ" />
              </Field>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
