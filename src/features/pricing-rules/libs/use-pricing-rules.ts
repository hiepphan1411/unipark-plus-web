import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pricingRulesService } from '@shared/services/pricing-rules.service';

const PRICING_RULES_KEY = ['pricing-rules'] as const;

export function usePricingRules() {
  return useQuery({
    queryKey: PRICING_RULES_KEY,
    queryFn: pricingRulesService.list,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchInterval: 30_000,
  });
}

export function useCreatePricingRule() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: pricingRulesService.create,
    onSuccess: () => client.invalidateQueries({ queryKey: PRICING_RULES_KEY }),
  });
}

export function useCancelPricingRule() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: pricingRulesService.cancel,
    // Huỷ lỗi thường do giá vừa tới giờ áp dụng - tải lại để bảng hiện đúng trạng thái
    onSettled: () => client.invalidateQueries({ queryKey: PRICING_RULES_KEY }),
  });
}
