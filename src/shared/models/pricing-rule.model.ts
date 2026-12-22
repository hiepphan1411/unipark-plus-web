export interface CreatePricingRule {
  name: string;
  basePrice: number;
  overnightPenalty: number;
  effectiveFrom: string;
}

export type PricingRuleStatus = 'SCHEDULED' | 'ACTIVE' | 'SUPERSEDED';

export interface PricingRule extends Omit<CreatePricingRule, 'effectiveFrom'> {
  id: number;
  effectiveFrom: string | null;
  status: PricingRuleStatus;
}
