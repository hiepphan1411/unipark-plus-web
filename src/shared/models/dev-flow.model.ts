import type { UserRole } from './user.model';
import type { AdminUserScoreDto } from './reputation.model';

// ============================================================
// Trang "Test luồng gửi xe" - khớp BE vehicle-checkin/dto/dev-parking-flow.dto.ts
// và DevParkingFlowService.
// ============================================================

/** Bước của 1 lượt vào/ra (BE util/flow-trace.ts). CARD/BARRIER chỉ cổng thật mới có. */
export type FlowStep =
  | 'CARD'
  | 'FACE'
  | 'AI'
  | 'MATCH'
  | 'SESSION'
  | 'PRICING'
  | 'PACKAGE'
  | 'PAYMENT'
  | 'SAVE'
  | 'REPUTATION'
  | 'NOTIFY'
  | 'BARRIER';

export type FlowStepStatus = 'pending' | 'running' | 'success' | 'warn' | 'error' | 'skipped';
export type FlowLogLevel = 'info' | 'success' | 'warn' | 'error';

export type DevFlowEvent =
  | {
      runId: string;
      kind: 'step';
      step: FlowStep;
      status: Exclude<FlowStepStatus, 'pending'>;
      message: string;
      at: string;
    }
  | {
      runId: string;
      kind: 'log';
      level: FlowLogLevel;
      step: FlowStep | null;
      message: string;
      at: string;
      data?: Record<string, unknown>;
    };

export type CheckoutPaymentMethod =
  | 'ACTIVE_PACKAGE'
  | 'WALLET_DEDUCTED'
  | 'WALLET_DEBT'
  | 'SEPAY_PENDING';

export interface FlowSession {
  id: string | number;
  userId: number | null;
  entryTime: string;
  exitTime: string | null;
  entryPlate: string;
  exitPlate: string | null;
  entryImage: string | null;
  exitImage: string | null;
  status: 'CHECKED_IN' | 'AWAITING_PAYMENT' | 'CHECKED_OUT';
  feeToBePaid: number | null;
  overnightPenalty?: number | null;
  checkoutPaymentMethod?: CheckoutPaymentMethod | null;
  durationMinutes?: number | null;
  estimatedFee?: number;
  coveredByPackage?: boolean;
}

export interface DevAccountOverview {
  user: {
    id: number;
    fullName: string | null;
    email: string;
    phoneNumber: string | null;
    role: UserRole;
    reputationPoint: number;
  };
  wallet: { balance: string; updatedAt: string };
  activePackage: {
    packageId: number;
    name: string;
    expiresAt: string;
    daysLeft: number;
    autoRenew: boolean;
    renewable: boolean;
  } | null;
  packages: {
    id: number;
    packageId: number;
    name: string;
    startsAt: string;
    expiresAt: string;
    autoRenew: boolean;
    active: boolean;
  }[];
  vehicles: { id: number; plate: string; isDefault: boolean }[];
  currentSession: FlowSession | null;
  sessions: FlowSession[];
  reputation: AdminUserScoreDto;
}

export interface PlateRecognition {
  plate: string;
  confidence: number;
  annotatedImage: string | null;
}

interface RunBase {
  runId: string;
  events: DevFlowEvent[];
}

export type DevCheckinResult =
  | (RunBase & { ok: true; recognition: PlateRecognition; session: FlowSession })
  | (RunBase & { ok: false; error: string });

export type DevCheckoutResult =
  | (RunBase & {
      ok: true;
      recognition: PlateRecognition;
      session: FlowSession;
      charge: { baseFee: number; overnightPenalty: number; isOvernight: boolean; total: number };
      coveredByPackage: boolean;
      fee: number;
      paymentMethod: CheckoutPaymentMethod;
      transactionId: number | null;
      reputationPenalty: { points: number; pointsBefore: number; pointsAfter: number } | null;
      wallet: { before: string; after: string };
    })
  | (RunBase & { ok: false; error: string });

// ---------- Trang "Test nạp tiền" (BE payment/feature/dev-wallet-flow.controller.ts) ----------

export interface TopupRequest {
  referenceCode: string;
  amount: number;
  bankAccountNumber: string;
  bankAccountName: string;
  bankBin: string;
  /** Ảnh PNG data URL của mã VietQR */
  qrCode: string;
}

export interface WalletTransaction {
  id: number;
  amount: string;
  type: 'TOPUP' | 'PARKING_FEE' | 'PACKAGE_PURCHASE' | 'REFUND';
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  referenceCode: string | null;
  sepayTransactionId?: number | null;
  createdAt: string;
}

export interface SimulateTransferResult {
  sepayTransactionId: number;
  transferAmount: number;
  transaction: WalletTransaction | null;
}

/** Sự kiện wallet:update của /ws/wallet (BE wallet.gateway.ts). */
export interface WalletUpdateEvent {
  userId: number;
  balance: string;
  transaction: WalletTransaction;
}
