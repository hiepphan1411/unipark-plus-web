// ============================================================
// Demo data cho Pricing & Packages
// TODO: GET /admin/pricing
// TODO: GET /admin/packages
// ============================================================

export interface PricingRule {
  id: number;
  vehicleType: 'motorcycle' | 'car';
  basePrice: number;
  maxHours: number;
  overtimeFee: number;
}

export const DEMO_PRICING: PricingRule[] = [
  { id: 1, vehicleType: 'motorcycle', basePrice: 5000, maxHours: 4, overtimeFee: 2000 },
  { id: 2, vehicleType: 'car', basePrice: 20000, maxHours: 4, overtimeFee: 10000 },
];

export interface MonthlyPackage {
  id: number;
  name: string;
  vehicleType: 'motorcycle' | 'car';
  price: number;
  days: number;
  targetRole: 'student' | 'lecturer';
  status: 'active' | 'inactive';
}

export const DEMO_PACKAGES: MonthlyPackage[] = [
  { id: 1, name: 'Gói Sinh Viên (Xe máy 30 ngày)', vehicleType: 'motorcycle', price: 120000, days: 30, targetRole: 'student', status: 'active' },
  { id: 2, name: 'Gói Giảng Viên (Xe máy 30 ngày)', vehicleType: 'motorcycle', price: 100000, days: 30, targetRole: 'lecturer', status: 'active' },
  { id: 3, name: 'Gói Giảng Viên (Ô tô 30 ngày)', vehicleType: 'car', price: 450000, days: 30, targetRole: 'lecturer', status: 'active' },
  { id: 4, name: 'Khuyến mãi Hè (Xe máy 60 ngày)', vehicleType: 'motorcycle', price: 200000, days: 60, targetRole: 'student', status: 'inactive' },
];
