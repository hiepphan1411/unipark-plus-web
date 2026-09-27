import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { ListTransactionsQuery } from '@shared/models/admin.model';

// ============================================================
// Hook dữ liệu màn Quản lý giao dịch - chỉ đọc
// ============================================================
export function useTransactionList(query: ListTransactionsQuery) {
  return useQuery({
    queryKey: ['admin', 'transactions', query],
    queryFn: () => adminService.listTransactions(query),
    placeholderData: keepPreviousData,
  });
}

export function useTransactionDetail(id: number | null) {
  return useQuery({
    queryKey: ['admin', 'transactions', 'detail', id],
    queryFn: () => adminService.getTransaction(id!),
    enabled: id !== null,
  });
}
