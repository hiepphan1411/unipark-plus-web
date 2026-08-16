// Feature-level register types
export type { RegisterRequest, UserResponseDto } from '@shared/models/user.model';

export interface RegisterPageState {
  isSubmitting: boolean;
  serverError: string | null;
  success: boolean;
}
