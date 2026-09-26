import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  REPUTATION_HUB_EVENTS,
  reputationHub,
  type ReputationHubEvent,
} from '@shared/services/reputation-hub';
import { COMPLAINTS_QUERY_KEY } from './use-complaints';

// Chỉ việc mới cần xử lý mới đếm "N mới", khiếu nại đã có người xử lý thì chỉ làm mới
const COUNTED: readonly ReputationHubEvent[] = [
  REPUTATION_HUB_EVENTS.VIOLATION_NEW,
  REPUTATION_HUB_EVENTS.COMPLAINT_NEW,
];

// ============================================================
// useReputationRealtime - màn Khiếu nại nghe hub, tự làm mới danh sách
// ============================================================
export function useReputationRealtime(events: readonly ReputationHubEvent[]) {
  const queryClient = useQueryClient();
  const [newCount, setNewCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const eventsRef = useRef(events);

  useEffect(() => reputationHub.onStatus(setIsConnected), []);

  useEffect(() => {
    const unsubscribers = eventsRef.current.map((event) =>
      reputationHub.subscribe(event, () => {
        if (COUNTED.includes(event)) setNewCount((count) => count + 1);
        void queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY });
      }),
    );
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [queryClient]);

  return { newCount, isConnected, clearNewCount: () => setNewCount(0) };
}
