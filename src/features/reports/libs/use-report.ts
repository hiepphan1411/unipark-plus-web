import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adminService } from '@shared/services/admin.service';
import type { ReportData, ReportGranularity } from '@shared/models/admin.model';

// ============================================================
// Hook dữ liệu màn Báo cáo thống kê
// ============================================================
export function useReport(from: string, to: string, granularity: ReportGranularity) {
  return useQuery({
    queryKey: ['admin', 'reports', from, to, granularity],
    queryFn: () => adminService.getReport(from, to, granularity),
    placeholderData: keepPreviousData,
  });
}

// Xuất CSV (UTF-8 BOM để Excel đọc đúng tiếng Việt) - 3 bảng nối tiếp trong 1 file
export function downloadReportCsv(report: ReportData, violationLabels: Record<string, string>) {
  const rows: (string | number)[][] = [
    ['Báo cáo UniPark+', `${report.from} → ${report.to}`],
    [],
    ['Kỳ', 'Phí gửi xe', 'Bán gói', 'Thu trước hoàn', 'Hoàn gói', 'Thu sau hoàn', 'Nạp ví'],
    ...report.revenue.map((r) => [r.bucket, r.parkingFee, r.packagePurchase, r.parkingFee + r.packagePurchase, r.refund, r.netRevenue, r.topup]),
    [],
    ['Loại vi phạm', 'Số lượt', 'Điểm đã trừ'],
    ...report.violationsByType.map((v) => [violationLabels[v.type] ?? v.type, v.count, v.points]),
    [],
    ['Giờ', 'Lượt vào', 'Lượt ra'],
    ...report.trafficByHour.map((h) => [`${String(h.hour).padStart(2, '0')}:00`, h.entries, h.exits]),
  ];
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `unipark-bao-cao-${report.from}_${report.to}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
