import { API_ENDPOINTS } from '../constants/api.constants';
import { http } from '../data-access/http.service';
import type { CreatePricingRule, PricingRule } from '../models/pricing-rule.model';

const endpoint = API_ENDPOINTS.pricingRules;

export const pricingRulesService = {
  list: () => http.get<PricingRule[]>(endpoint),
  create: (data: CreatePricingRule) => http.post<PricingRule>(endpoint, data),
  cancel: (id: number) => http.delete<PricingRule>(`${endpoint}/${id}`),
};
