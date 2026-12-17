import { create } from 'zustand';

export interface StaffAlert {
  id: string;
  title: string;
  body: string;
  urgent: boolean;
  /** Đường dẫn mở khi bấm "Xem" */
  href: string | null;
  at: number;
}

const MAX_ALERTS = 5;

interface StaffAlertState {
  alerts: StaffAlert[];
  push: (alert: StaffAlert) => void;
  dismiss: (id: string) => void;
}

export const useStaffAlertStore = create<StaffAlertState>()((set) => ({
  alerts: [],
  push: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts.filter((a) => a.id !== alert.id)].slice(0, MAX_ALERTS),
    })),
  dismiss: (id) => set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) })),
}));
