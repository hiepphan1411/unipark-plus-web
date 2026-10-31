import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { gateMonitorService } from '@shared/services/gate-monitor.service';
import type { GateEntryAttemptEvent, GateExitAttemptEvent } from '@shared/models/gate-monitor.model';
import type { GateFlowRun } from './gate-flow-run';

export interface PlatePrompt {
  /** Lượt đang lỗi - emergency scan không qua luồng từng bước nên có thể null */
  runId: string | null;
  cardUid: string | null;
  attemptCount: number;
  detectedPlate: string | null;
  candidatePlates: string[];
  exitScanId?: string;
}

type AttemptEvent = GateEntryAttemptEvent | GateExitAttemptEvent;

function needsPlate(event: AttemptEvent): boolean {
  // Biển đọc được mà không khớp thì còn 3 lượt quẹt lại trước khi nhờ bảo vệ: có thể là xe khác thật
  return event.outcome === 'AI_LOW_CONFIDENCE' || event.requiresEmergency;
}

// ============================================================
// usePlatePrompt - quyết định khi nào bật popup nhập biển số trong lúc chạy tự động. 2 nguồn: sự kiện
// kết quả (AI không đọc được) và bước AI báo lỗi trong tiến trình (camera không chụp được thì BE
// không phát sự kiện kết quả nào). `hold` = đang gửi xác nhận tay: lượt tay cũng sinh runId mới,
// không được đóng popup lúc đó vì lỗi trả về còn phải hiện trong popup.
// ============================================================
export function usePlatePrompt(event: AttemptEvent | null, run: GateFlowRun | null, hold: boolean) {
  const [prompt, setPrompt] = useState<PlatePrompt | null>(null);
  const runId = run?.runId ?? null;
  const aiFailed = run?.steps.AI?.status === 'error';

  useEffect(() => {
    if (!aiFailed) return;
    setPrompt((current) =>
      current?.runId === runId
        ? current
        : { runId, cardUid: run?.cardUid ?? null, attemptCount: 0, detectedPlate: null, candidatePlates: [] },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiFailed, runId]);

  useEffect(() => {
    if (!event) return;
    if (!needsPlate(event)) {
      setPrompt(null);
      return;
    }
    setPrompt({
      runId,
      cardUid: event.cardUid,
      attemptCount: event.attemptCount,
      detectedPlate: event.detectedPlate,
      candidatePlates: event.candidatePlates ?? [],
      exitScanId: 'exitScanId' in event ? event.exitScanId : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  // Khách quẹt lại: nhường cho lượt mới, lượt đó lỗi tiếp thì popup tự bật lại
  useEffect(() => {
    if (!hold && runId) setPrompt((current) => (current?.runId && current.runId !== runId ? null : current));
  }, [hold, runId]);

  return { prompt, dismiss: () => setPrompt(null) };
}

/** Biển xe đang trong bãi - gợi ý lúc nhập tay ở cổng ra. Chỉ tải khi có ô nhập đang mở. */
export function useParkedPlates(enabled: boolean) {
  const { data, isSuccess } = useQuery({
    queryKey: ['vehicle-checkin', 'parked-plates'],
    queryFn: () => gateMonitorService.getActiveSessions(),
    enabled,
    staleTime: 10_000,
  });
  return { plates: data?.map((session) => session.plate) ?? [], isLoaded: isSuccess };
}
