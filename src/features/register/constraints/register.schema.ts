import { z } from 'zod';

// ============================================================
// Register Zod Schema
// ============================================================
export const registerSchema = z
  .object({
    email: z
      .string()
      .min(1, 'Email không được để trống')
      .email('Email không hợp lệ'),
    fullName: z
      .string()
      .min(1, 'Họ tên không được để trống')
      .min(2, 'Họ tên phải có ít nhất 2 ký tự'),
    phoneNumber: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^(0|\+84)[0-9]{9}$/.test(val),
        { message: 'Số điện thoại không hợp lệ (VD: 0901234567)' }
      ),
    password: z
      .string()
      .min(1, 'Mật khẩu không được để trống')
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
