// Feature-level login types (extends/re-exports shared models if needed)
export type { LoginRequest, AuthResponse } from '@shared/models/user.model';

// Login form specific state
export interface LoginPageState {
  isSubmitting: boolean;
  serverError: string | null;
}
