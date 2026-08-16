import { z } from 'zod';

// ============================================================
// Login Zod Schema - validation rules
// ============================================================
export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email hoặc Tên đăng nhập không được để trống'),
  password: z
    .string()
    .min(1, 'Mật khẩu không được để trống')
    .min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
