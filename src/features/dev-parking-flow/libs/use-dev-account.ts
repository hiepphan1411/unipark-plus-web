import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { devFlowService } from '@shared/services/dev-flow.service';

const overviewKey = (userId: number | null) => ['dev-flow', 'overview', userId] as const;

/** Trạng thái tài khoản test - tab Trạng thái và điều kiện mở tab Check-in/Check-out. */
export function useDevAccount(userId: number | null) {
  const queryClient = useQueryClient();

  const overview = useQuery({
    queryKey: overviewKey(userId),
    queryFn: () => devFlowService.overview(userId!),
    enabled: userId !== null,
  });

  const setWallet = useMutation({
    mutationFn: (balance: number) => devFlowService.setWallet(userId!, balance),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: overviewKey(userId) }),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: overviewKey(userId) });

  return { overview, setWallet, refresh };
}

/** Dòng đầu bảng giá - đúng dòng BE dùng để tính phí. */
export function usePricingRule() {
  return useQuery({
    queryKey: ['dev-flow', 'pricing-rule'],
    queryFn: async () => {
      const rules = await devFlowService.pricingRules();
      const rule = rules[0];
      return rule
        ? { baseFee: Number(rule.basePrice), overnightPenalty: Number(rule.overnightPenalty ?? 0) }
        : null;
    },
    staleTime: 60_000,
  });
}

/** Cùng quy tắc BE (pricing.service isOvernightStay): khác ngày theo giờ Việt Nam là qua đêm. */
export function isOvernightStay(entry: Date, exit: Date): boolean {
  const day = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  return exit > entry && day(entry) !== day(exit);
}
