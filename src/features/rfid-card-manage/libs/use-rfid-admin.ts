import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { PageQuery, RfidCardListFilter } from '@shared/models/admin.model';

// ============================================================
// Danh sách thẻ + lịch sử gán/thu hồi (GET /admin/rfid-cards, /admin/rfid-cards/history)
// ============================================================
export function useRfidCardList(query: PageQuery & { status?: RfidCardListFilter }) {
  return useQuery({
    queryKey: ['vehicle-checkin', 'rfid-cards', query],
    queryFn: () => adminService.listRfidCards(query),
    placeholderData: keepPreviousData,
  });
}

export function useRfidHistory(query: PageQuery, cardUid?: string) {
  return useQuery({
    queryKey: ['vehicle-checkin', 'rfid-history', cardUid ?? 'all', query],
    queryFn: () => adminService.rfidHistory(query, cardUid),
    placeholderData: keepPreviousData,
  });
}
