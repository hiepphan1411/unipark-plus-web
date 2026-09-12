import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  LogIn,
  AlertCircle,
  Leaf,
  Check,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { loginSchema } from '../constraints/login.schema';
import type { LoginFormValues } from '../constraints/login.schema';
import { useLogin } from '../libs/use-login';
import { Input } from '@shared/ui/Input';
import { APP_THEMES } from '@shared/constants/theme.constants';
import type { ThemeId } from '@shared/constants/theme.constants';
import { useThemeStore } from '@shared/store/theme.store';
import { ROUTES } from '@shared/constants/api.constants';

const OTP_LENGTH = 6;

// ============================================================
// LoginPage Component
// ============================================================
export function LoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const { login, verifyOtp, backToCredentials, isLoading, serverError, clearError, isOtpPhase } = useLogin();
  const { themeId, setTheme } = useThemeStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: LoginFormValues) => login(values);

  return (
    <div
      className="min-h-screen flex"
      style={{ background: 'var(--color-bg-page)' }}
    >
      {/* ── LEFT PANEL - Branding ── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 p-10 relative overflow-hidden"
        style={{ background: 'var(--color-primary)' }}
      >
        {/* Subtle pattern */}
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
          <p className="text-sm text-white/70 leading-relaxed max-w-xs">
            Hệ thống quản lý bãi đỗ xe thông minh cho trường đại học
          </p>
        </div>

        {/* Feature list */}
        <div className="relative z-10 flex flex-col gap-3">
          {[
            { icon: <Check className="w-4 h-4" />, text: 'Đặt chỗ đỗ xe thông minh theo thời gian thực' },
            { icon: <Check className="w-4 h-4" />, text: 'Quản lý phương tiện, lịch sử ra vào' },
            { icon: <Check className="w-4 h-4" />, text: 'Hệ thống điểm uy tín minh bạch' },
            { icon: <Check className="w-4 h-4" />, text: 'Thông báo tức thời qua MQTT' },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-3">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}
              >
                {item.icon}
              </div>
              <p className="text-sm text-white/80 leading-snug">{item.text}</p>
            </div>
          ))}
        </div>

        {/* Footer */}
        <p className="relative z-10 text-xs text-white/40">
          © 2025 UniPark Plus. All rights reserved.
        </p>
      </div>

      {/* ── RIGHT PANEL - Form ── */}
      <div className="flex-1 flex flex-col">
        {/* Top bar with theme picker */}
        <div
          className="flex items-center justify-between px-8 py-4 border-b"
          style={{ borderColor: 'var(--color-border-subtle)' }}
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <Leaf className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
            <span className="font-semibold text-sm" style={{ color: 'var(--color-text-main)' }}>
              UniPark Plus
            </span>
          </div>
          <div className="hidden lg:block" />

          {/* Theme Switcher */}
          <ThemePicker activeTheme={themeId} onSelect={setTheme} />
        </div>

        {/* Form area */}
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-sm animate-fade-in-up">
            {isOtpPhase ? (
              <OtpStep
                isLoading={isLoading}
                serverError={serverError}
                onVerify={verifyOtp}
                onBack={backToCredentials}
                clearError={clearError}
              />
            ) : (
              <CredentialsStep
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                isLoading={isLoading}
                serverError={serverError}
                errors={errors}
                register={register}
                onSubmit={handleSubmit(onSubmit)}
                onForgotPassword={() => navigate(ROUTES.FORGOT_PASSWORD)}
              />
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="px-8 py-3 flex items-center justify-center gap-4"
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
// CredentialsStep — email + password form
// ============================================================
function CredentialsStep({
  showPassword,
  setShowPassword,
  isLoading,
  serverError,
  errors,
  register,
  onSubmit,
  onForgotPassword,
}: {
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  isLoading: boolean;
  serverError: string | null;
  errors: Partial<Record<string, { message?: string }>>;
  register: ReturnType<typeof useForm<LoginFormValues>>['register'];
  onSubmit: React.FormEventHandler;
  onForgotPassword: () => void;
}) {
  return (
    <>
      {/* Heading */}
      <div className="mb-8">
        <h1
          className="text-2xl font-bold mb-1"
          style={{ color: 'var(--color-text-main)' }}
        >
          Đăng nhập
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Chào mừng bạn trở lại! Vui lòng nhập thông tin để tiếp tục.
        </p>
      </div>

      {/* Form */}
      <form
        id="login-form"
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        {/* Server error */}
        {serverError && (
          <div
            id="login-server-error"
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

        {/* Email */}
        <Input
          id="login-email"
          type="text"
          label="Email / Tên đăng nhập"
          placeholder="email@unipark.edu.vn"
          autoComplete="username"
          error={(errors as Record<string, { message?: string }>).email?.message}
          leftIcon={<Mail className="w-4 h-4" />}
          {...register('email')}
        />

        {/* Password */}
        <div className="flex flex-col" style={{ gap: '6px' }}>
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="form-label"
              style={{ marginBottom: 0 }}
            >
              Mật khẩu
            </label>
            <button
              type="button"
              id="forgot-password-link"
              className="text-xs font-medium transition-colors"
              style={{ color: 'var(--color-primary)' }}
              onClick={onForgotPassword}
              onMouseOver={(e) => (e.currentTarget.style.opacity = '0.75')}
              onMouseOut={(e) => (e.currentTarget.style.opacity = '1')}
            >
              Quên mật khẩu?
            </button>
          </div>
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            autoComplete="current-password"
            error={(errors as Record<string, { message?: string }>).password?.message}
            leftIcon={<Lock className="w-4 h-4" />}
            rightSlot={
              <button
                type="button"
                id="toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                className="flex items-center transition-opacity hover:opacity-70"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                style={{ cursor: 'pointer' }}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            }
            {...register('password')}
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          id="login-submit-btn"
          className="btn btn-primary flex items-center justify-center gap-2 mt-2"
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
              Đang đăng nhập...
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              Đăng nhập
            </>
          )}
        </button>
      </form>
    </>
  );
}

// ============================================================
// OtpStep — xác thực OTP thiết bị mới (inline, không navigate)
// ============================================================
function OtpStep({
  isLoading,
  serverError,
  onVerify,
  onBack,
  clearError,
}: {
  isLoading: boolean;
  serverError: string | null;
  onVerify: (otp: string) => void;
  onBack: () => void;
  clearError: () => void;
}) {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    clearError();
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    const newOtp = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((char, i) => { newOtp[i] = char; });
    setOtp(newOtp);
    const nextEmpty = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[nextEmpty]?.focus();
  };

  const joined = otp.join('');
  const canSubmit = joined.length === OTP_LENGTH && !isLoading;

  return (
    <>
      {/* Back button */}
      <button
        type="button"
        id="otp-back-btn"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm mb-6 transition-opacity hover:opacity-70"
        style={{ color: 'var(--color-text-muted)' }}
      >
        <ArrowLeft className="w-4 h-4" />
        Quay lại
      </button>

      {/* Heading */}
      <div className="mb-8">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
          style={{ background: 'var(--color-primary-alpha)' }}
        >
          <ShieldCheck className="w-6 h-6" style={{ color: 'var(--color-primary)' }} />
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-main)' }}>
          Xác thực thiết bị
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Chúng tôi đã gửi mã xác thực đến email của bạn. Nhập mã gồm{' '}
          <span className="font-semibold">{OTP_LENGTH} chữ số</span> để tiếp tục.
        </p>
      </div>

      {/* OTP boxes */}
      <div className="flex gap-2.5 mb-5" onPaste={handlePaste}>
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el; }}
            id={`otp-box-${index}`}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className="flex-1 text-center text-xl font-bold rounded-xl transition-all outline-none"
            style={{
              height: '56px',
              background: 'var(--color-bg-card)',
              border: `2px solid ${digit ? 'var(--color-primary)' : 'var(--color-border-subtle)'}`,
              color: 'var(--color-text-main)',
              boxShadow: digit ? '0 0 0 3px var(--color-primary-alpha)' : 'none',
            }}
          />
        ))}
      </div>

      {/* Error */}
      {serverError && (
        <div
          id="otp-server-error"
          className="flex items-start gap-2.5 p-3 rounded-lg text-sm animate-scale-in mb-4"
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

      {/* Submit */}
      <button
        type="button"
        id="otp-submit-btn"
        className="btn btn-primary flex items-center justify-center gap-2"
        disabled={!canSubmit}
        onClick={() => onVerify(joined)}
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
            Đang xác thực...
          </>
        ) : (
          <>
            <ShieldCheck className="w-4 h-4" />
            Xác nhận
          </>
        )}
      </button>
    </>
  );
}

// ============================================================
// ThemePicker sub-component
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
      {/* Trigger */}
      <button
        type="button"
        id="theme-picker-trigger"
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
        <span
          className="w-3.5 h-3.5 rounded-full shrink-0"
          style={{ background: current.primary }}
        />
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

      {/* Dropdown */}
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
            aria-label="Chọn giao diện"
          >
            <div className="p-1.5">
              <p
                className="px-2 py-1 text-xs font-medium mb-1"
                style={{ color: 'var(--color-text-muted)' }}
              >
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
                    id={`theme-option-${theme.id}`}
                    onClick={() => {
                      onSelect(theme.id);
                      setOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all text-xs"
                    style={{
                      background: isActive ? 'var(--color-primary-alpha)' : 'transparent',
                      color: isActive ? 'var(--color-primary)' : 'var(--color-text-body)',
                    }}
                    onMouseOver={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'var(--color-bg-accent)';
                    }}
                    onMouseOut={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                      style={{ background: theme.primary }}
                    >
                      {isActive && <Check className="w-3 h-3 text-white" strokeWidth={2.5} />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium leading-tight">{theme.name}</p>
                      <p
                        className="leading-tight truncate"
                        style={{ color: 'var(--color-text-muted)', fontSize: '10px' }}
                      >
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
