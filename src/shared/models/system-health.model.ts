// GET /monitoring/health (core: modules/monitoring)
export type HealthState = 'up' | 'degraded' | 'down' | 'unknown';

export interface HealthComponent {
  key: string;
  label: string;
  state: HealthState;
  stateLabel: string;
  critical: boolean;
  detail: string;
  latencyMs: number | null;
  since: string | null;
}

export interface SystemHealth {
  overall: HealthState;
  checkedAt: string;
  startedAt: string;
  uptimeSeconds: number;
  components: HealthComponent[];
  events: { time: string; message: string }[];
}
