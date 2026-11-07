import { formatMoney } from './format.utils';

interface RevenueTooltipRow {
  label: string;
  parkingFee: number;
  packagePurchase: number;
  refund: number;
  netRevenue: number;
}

export function revenueTooltip(params: unknown, rows: RevenueTooltipRow[]): string {
  const point = (Array.isArray(params) ? params[0] : params) as { dataIndex?: number } | undefined;
  const row = typeof point?.dataIndex === 'number' ? rows[point.dataIndex] : undefined;
  if (!row) return '';
  const label = row.label.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
  return [label, `Phí gửi xe: ${formatMoney(row.parkingFee)}`, `Bán gói: ${formatMoney(row.packagePurchase)}`,
    `Thu trước hoàn: ${formatMoney(row.parkingFee + row.packagePurchase)}`, `Hoàn gói: ${formatMoney(row.refund)}`,
    `Thu sau hoàn: ${formatMoney(row.netRevenue)}`].join('<br/>');
}
