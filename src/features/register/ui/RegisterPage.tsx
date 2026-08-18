import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Phone,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Leaf,
  Check,
  ArrowLeft,
  Shield,
} from 'lucide-react';
import { registerSchema } from '../constraints/register.schema';
import type { RegisterFormValues } from '../constraints/register.schema';
import { useRegister } from '../libs/use-register';
import { Input } from '@shared/ui/Input';
import { ROUTES } from '@shared/constants/api.constants';
import { APP_THEMES } from '@shared/constants/theme.constants';
import type { ThemeId } from '@shared/constants/theme.constants';
import { useThemeStore } from '@shared/store/theme.store';

// ============================================================
// RegisterPage Component
// ============================================================
export function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();
  const { register: doRegister, isLoading, serverError, isSuccess } = useRegister();
  const { themeId, setTheme } = useThemeStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      fullName: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    },
  });

  const passwordValue = watch('password', '');

  // Password strength indicator
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = (values: RegisterFormValues) => doRegister(values);

  // ── Success state ──
  if (isSuccess) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ background: 'var(--color-bg-page)' }}
      >
        <div
          className="w-full max-w-sm text-center p-10 animate-scale-in"
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: '20px',
          }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ background: 'var(--color-success-alpha)' }}
          >
            <CheckCircle2 className="w-8 h-8" style={{ color: 'var(--color-success)' }} />
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text-main)' }}>
            Đăng ký thành công!
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--color-text-muted)' }}>
            Tài khoản của bạn đã được tạo. Đang chuyển đến trang đăng nhập...
          </p>
          <div
            className="h-1 rounded-full overflow-hidden"
            style={{ background: 'var(--color-border-subtle)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                background: 'var(--color-success)',
                width: '100%',
                transition: 'width 2s linear',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ background: 'var(--color-bg-page)' }}
    >
      {/* ── LEFT PANEL - Branding ── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[400px] shrink-0 p-10 relative overflow-hidden"
        style={{ background: 'var(--color-primary)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 80%, rgba(255,255,255,0.08) 0%, transparent 50%),
                              radial-gradient(circle at 80% 20%, rgba(255,255,255,0.06) 0%, transparent 50%)`,
          }}
        />

        {/* Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(255,255,255,0.2)' }}
            >
              <Leaf className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
            <span className="font-bold text-xl text-white tracking-tight">
              UniPark Plus
            </span>
          </div>
          <p className="text-sm text-white/70 leading-relaxed">
            Tạo tài khoản để bắt đầu sử dụng hệ thống quản lý bãi đỗ xe thông minh
          </p>
        </div>

        {/* Benefits */}
        <div className="relative z-10 flex flex-col gap-4">
          <p className="text-xs font-semibold text-white/50 uppercase tracking-wider">
            Quyền lợi khi đăng ký
          </p>
          {[
            { icon: <Shield className="w-4 h-4" />, text: 'Tài khoản bảo mật với JWT + refresh token' },
            { icon: <Check className="w-4 h-4" />, text: 'Đặt chỗ đỗ xe ưu tiên theo điểm uy tín' },
            { icon: <Check className="w-4 h-4" />, text: 'Nhận thông báo tức thời qua MQTT' },
            { icon: <Check className="w-4 h-4" />, text: 'Lịch sử ra vào chi tiết, minh bạch' },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-3">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'rgba(255,255,255,0.15)', color: 'white' }}
              >
                {item.icon}
              </div>
              <p className="text-sm text-white/75 leading-snug mt-0.5">{item.text}</p>
            </div>
          ))}
        </div>

        <p className="relative z-10 text-xs text-white/40">
          © 2025 UniPark Plus. All rights reserved.
        </p>
      </div>

      {/* ── RIGHT PANEL - Form ── */}
      <div className="flex-1 flex flex-col overflow-y-auto">
        {/* Top bar */}
        <div
          className="flex items-center justify-between px-8 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          <button
            type="button"
            onClick={() => navigate(ROUTES.LOGIN)}
            className="flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: 'var(--color-text-muted)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại đăng nhập
          </button>

          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <Leaf className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            <span className="font-semibold text-sm" style={{ color: 'var(--color-text-main)' }}>
              UniPark Plus
            </span>
          </div>

          <ThemePicker activeTheme={themeId} onSelect={setTheme} />
        </div>

        {/* Form area */}
        <div className="flex-1 flex items-start justify-center p-6 pt-8">
          <div className="w-full max-w-sm animate-fade-in-up">
            {/* Heading */}
            <div className="mb-6">
              <h1
                className="text-2xl font-bold mb-1"
                style={{ color: 'var(--color-text-main)' }}
              >
                Tạo tài khoản
              </h1>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                Điền thông tin bên dưới để đăng ký tài khoản mới.
              </p>
            </div>

            {/* Form */}
            <form
              id="register-form"
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="flex flex-col gap-4"
            >
              {/* Server error */}
              {serverError && (
                <div
                  id="register-server-error"
                  className="flex items-start gap-2.5 p-3 rounded-lg text-sm animate-scale-in"
                  style={{
                    background: 'var(--color-danger-alpha)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    color: 'var(--color-danger)',
                  }}
                  role="alert"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              {/* Họ tên */}
              <Input
                id="register-hoten"
                type="text"
                label="Họ và tên"
                placeholder="Nguyễn Văn A"
                autoComplete="name"
                error={errors.fullName?.message}
                leftIcon={<User className="w-4 h-4" />}
                {...register('fullName')}
              />

              {/* Email */}
              <Input
                id="register-email"
                type="email"
                label="Email"
                placeholder="email@truong.edu.vn"
                autoComplete="email"
                error={errors.email?.message}
                leftIcon={<Mail className="w-4 h-4" />}
                {...register('email')}
              />

              {/* Số điện thoại (optional) */}
              <Input
                id="register-phone"
                type="tel"
                label="Số điện thoại"
                placeholder="0901 234 567 (không bắt buộc)"
                autoComplete="tel"
                hint="Có thể bỏ qua nếu không muốn điền"
                error={errors.phoneNumber?.message}
                leftIcon={<Phone className="w-4 h-4" />}
                {...register('phoneNumber')}
              />

              {/* Password */}
              <div>
                <Input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  label="Mật khẩu"
                  placeholder="Tối thiểu 8 ký tự"
                  autoComplete="new-password"
                  error={errors.password?.message}
                  leftIcon={<Lock className="w-4 h-4" />}
                  rightSlot={
                    <button
                      type="button"
                      id="toggle-password-register"
                      onClick={() => setShowPassword((v) => !v)}
                      className="flex items-center hover:opacity-70 transition-opacity"
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      style={{ cursor: 'pointer' }}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                  {...register('password')}
                />

                {/* Password strength bar */}
                {passwordValue.length > 0 && (
                  <div className="mt-2">
                    <div
                      className="flex gap-1 mb-1"
                      role="progressbar"
                      aria-valuenow={strength.score}
                      aria-valuemax={4}
                      aria-label="Độ mạnh mật khẩu"
                    >
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className="flex-1 h-1 rounded-full transition-all duration-300"
                          style={{
                            background:
                              strength.score >= level
                                ? strength.color
                                : 'var(--color-border-subtle)',
                          }}
                        />
                      ))}
                    </div>
                    <p className="text-xs" style={{ color: strength.color }}>
                      {strength.label}
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <Input
                id="register-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                label="Xác nhận mật khẩu"
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                error={errors.confirmPassword?.message}
                leftIcon={<Lock className="w-4 h-4" />}
                rightSlot={
                  <button
                    type="button"
                    id="toggle-confirm-password"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="flex items-center hover:opacity-70 transition-opacity"
                    aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    style={{ cursor: 'pointer' }}
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                {...register('confirmPassword')}
              />

              {/* Terms note */}
              <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
                Bằng cách đăng ký, bạn đồng ý với{' '}
                <button
                  type="button"
                  className="font-medium underline underline-offset-2"
                  style={{ color: 'var(--color-primary)' }}
                >
                  Điều khoản sử dụng
                </button>{' '}
                và{' '}
                <button
                  type="button"
                  className="font-medium underline underline-offset-2"
                  style={{ color: 'var(--color-primary)' }}
                >
                  Chính sách bảo mật
                </button>{' '}
                của UniPark Plus.
              </p>

              {/* Submit */}
              <button
                type="submit"
                id="register-submit-btn"
                className="btn btn-primary flex items-center justify-center gap-2"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span
                      className="w-4 h-4 rounded-full animate-spin shrink-0"
                      style={{
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTopColor: 'white',
                      }}
                    />
                    Đang tạo tài khoản...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Tạo tài khoản
                  </>
                )}
              </button>
            </form>

            {/* Login link */}
            <p
              className="text-center text-sm mt-5"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Đã có tài khoản?{' '}
              <Link
                to={ROUTES.LOGIN}
                id="login-link"
                className="font-semibold transition-opacity hover:opacity-75"
                style={{ color: 'var(--color-primary)' }}
              >
                Đăng nhập ngay
              </Link>
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="px-8 py-3 flex items-center justify-center gap-4 shrink-0"
          style={{ borderTop: '1px solid var(--color-border-subtle)' }}
        >
          {['Chính sách bảo mật', 'Điều khoản sử dụng', 'Hỗ trợ'].map((item) => (
            <button
              key={item}
              type="button"
              className="text-xs transition-colors hover:underline"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Password strength helper
// ============================================================
function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: '', color: '' };

  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { score: 1, label: 'Rất yếu', color: 'var(--color-danger)' },
    { score: 2, label: 'Yếu', color: 'var(--color-warning)' },
    { score: 3, label: 'Trung bình', color: '#3b82f6' },
    { score: 4, label: 'Mạnh', color: 'var(--color-success)' },
  ];

  return levels[score - 1] ?? { score: 0, label: '', color: '' };
}

// ============================================================
// ThemePicker (dùng chung với LoginPage)
// ============================================================
function ThemePicker({
  activeTheme,
  onSelect,
}: {
  activeTheme: ThemeId;
  onSelect: (id: ThemeId) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = APP_THEMES.find((t) => t.id === activeTheme)!;

  return (
    <div className="relative">
      <button
        type="button"
        id="theme-picker-trigger-register"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
        style={{
          background: 'var(--color-bg-accent)',
          border: '1px solid var(--color-border-subtle)',
          color: 'var(--color-text-body)',
        }}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: current.primary }} />
        <span>{current.name}</span>
        <svg
          className="w-3 h-3 transition-transform"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)' }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 top-full mt-1.5 z-20 w-56 rounded-xl overflow-hidden animate-scale-in"
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-subtle)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
            }}
            role="listbox"
          >
            <div className="p-1.5">
              <p className="px-2 py-1 text-xs font-medium mb-1" style={{ color: 'var(--color-text-muted)' }}>
                Giao diện màu sắc
              </p>
              {APP_THEMES.map((theme) => {
                const isActive = theme.id === activeTheme;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    id={`theme-option-register-${theme.id}`}
                    onClick={() => { onSelect(theme.id); setOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-all"
                    style={{
                      background: isActive ? 'var(--color-primary-alpha)' : 'transparent',
                      color: isActive ? 'var(--color-primary)' : 'var(--color-text-body)',
                    }}
                    onMouseOver={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--color-bg-accent)'; }}
                    onMouseOut={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                      style={{ background: theme.primary }}
                    >
                      {isActive && <Check className="w-3 h-3 text-white" strokeWidth={2.5} />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium leading-tight">{theme.name}</p>
                      <p className="leading-tight truncate" style={{ color: 'var(--color-text-muted)', fontSize: '10px' }}>
                        {theme.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
