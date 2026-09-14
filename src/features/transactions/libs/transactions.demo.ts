// ============================================================
// Demo data cho Financial Transactions
// TODO: GET /admin/transactions
// ============================================================

export interface Transaction {
  id: string;
  txId: string;
  userName: string;
  type: 'topup' | 'deduct' | 'package' | 'refund';
  amount: number;
  status: 'pending' | 'success' | 'failed';
  time: string;
  sepayRef?: string;
  sepayPayload?: string;
}

export const DEMO_TRANSACTIONS: Transaction[] = [
  { id: '1', txId: 'TX-10001', userName: 'Nguyễn Văn A', type: 'topup', amount: 50000, status: 'success', time: '2026-09-14 10:20', sepayRef: 'SP-987654321', sepayPayload: '{"gateway":"momo","amount":50000,"status":"success"}' },
  { id: '2', txId: 'TX-10002', userName: 'Trần Thị B', type: 'deduct', amount: 5000, status: 'success', time: '2026-09-14 11:30' },
  { id: '3', txId: 'TX-10003', userName: 'Lê Văn C', type: 'package', amount: 120000, status: 'success', time: '2026-09-14 12:45' },
  { id: '4', txId: 'TX-10004', userName: 'Phạm Thị D', type: 'topup', amount: 100000, status: 'pending', time: '2026-09-14 14:10' },
  { id: '5', txId: 'TX-10005', userName: 'Hoàng Văn E', type: 'refund', amount: 5000, status: 'success', time: '2026-09-14 14:30' },
];

export const TX_STATS = {
  totalTopup: 1250000,
  totalDeduct: 345000,
  pendingTx: 12,
};
