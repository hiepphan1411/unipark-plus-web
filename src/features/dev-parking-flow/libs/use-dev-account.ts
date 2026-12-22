import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { devFlowService } from '@shared/services/dev-flow.service';
import { pricingRulesService } from '@shared/services/pricing-rules.service';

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

/** Cùng quy tắc BE (getRuleForEntry): biểu giá có hiệu lực lúc xe vào, chưa có thì lấy biểu giá sớm nhất. */
export function usePricingRule(entryTime: Date) {
  return useQuery({
    queryKey: ['pricing-rules'],
    queryFn: pricingRulesService.list,
    select: (rules) => {
      const applied = rules
        .filter((r) => r.effectiveFrom && r.status !== 'SCHEDULED')
        .sort((a, b) => Date.parse(b.effectiveFrom!) - Date.parse(a.effectiveFrom!));
      const rule = applied.find((r) => Date.parse(r.effectiveFrom!) <= entryTime.getTime()) ?? applied.at(-1);
      return rule ? { baseFee: rule.basePrice, overnightPenalty: rule.overnightPenalty } : null;
    },
    refetchOnMount: 'always',
    refetchInterval: 30_000,
  });
}

/** Cùng quy tắc BE (pricing.service isOvernightStay): khác ngày theo giờ Việt Nam là qua đêm. */
export function isOvernightStay(entry: Date, exit: Date): boolean {
  const day = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  return exit > entry && day(entry) !== day(exit);
}
