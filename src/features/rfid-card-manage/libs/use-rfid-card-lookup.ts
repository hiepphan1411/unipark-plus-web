import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { rfidCardService } from '@shared/services/rfid-card.service';

const DEBOUNCE_MS = 350;

// ============================================================
// useRfidCardLookup Hook - tra cứu trạng thái 1 thẻ theo UID (map
// GET /vehicle-checkin/rfid-cards/:cardUid), debounce theo UID gõ tay.
// ============================================================
export function useRfidCardLookup(cardUid: string) {
  const [debouncedUid, setDebouncedUid] = useState(cardUid);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedUid(cardUid), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [cardUid]);

  const trimmed = debouncedUid.trim();

  const { data, isFetching } = useQuery({
    queryKey: ['vehicle-checkin', 'rfid-card-lookup', trimmed],
    queryFn: () => rfidCardService.lookup(trimmed),
    enabled: trimmed.length > 0,
  });

  return {
    card: trimmed.length > 0 ? (data ?? null) : null,
    isLooking: isFetching,
  };
}
