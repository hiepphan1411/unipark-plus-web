import { useState, useRef, useEffect } from 'react';
import type { ClipboardEvent, FormEventHandler, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { clsx } from 'clsx';
import { loginSchema } from '../constraints/login.schema';
import type { LoginFormValues } from '../constraints/login.schema';
import { useLogin } from '../libs/use-login';
import { AppearanceControl } from './AppearanceControl';
import { LoginBackdrop } from './LoginBackdrop';
import { Button } from '@shared/ui/Button';
import { Input } from '@shared/ui/Input';
import { LogoWordmark } from '@shared/ui/Logo';
import { CONTROL } from '@shared/ui/form/fields';
import { Icon } from '@shared/ui/layout';
import { ROUTES } from '@shared/constants/api.constants';
import { cn } from '@shared/utils/cn';

const OTP_LENGTH = 6;

// Chrome tô nền xanh nhạt lên ô được tự điền và không cho ghi đè, chỉ có thể hoãn bằng transition
// - giữ cho ô vẫn trong suốt trên thẻ kính, chữ vẫn theo màu của chế độ sáng/tối
const AUTOFILL =
  'autofill:transition-[background-color] autofill:duration-[9999s] ' +
  'autofill:[-webkit-text-fill-color:var(--color-text-main)]';

const TITLE = 'text-[34px] leading-[1.12] font-bold tracking-[-.032em] text-main';

// ============================================================
// LoginPage - ảnh nền mờ + thẻ kính, cùng ngôn ngữ giao diện với AppShell
// ============================================================
export function LoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const { login, verifyOtp, backToCredentials, isLoading, serverError, clearError, isOtpPhase } = useLogin();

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
    <div className="relative isolate flex min-h-dvh items-center justify-center px-4 py-[72px] font-sans">
      <LoginBackdrop />
      <AppearanceControl />

      <main className="w-full max-w-[420px] animate-dialog-in rounded-sheet bg-elevated p-6 shadow-card sm:p-8">
        <div key={isOtpPhase ? 'otp' : 'credentials'} className="animate-page-in-right">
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
      </main>
    </div>
  );
}

// ============================================================
// CredentialsStep - email + mật khẩu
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
  errors: FieldErrors<LoginFormValues>;
  register: UseFormRegister<LoginFormValues>;
  onSubmit: FormEventHandler;
  onForgotPassword: () => void;
}) {
  return (
    <>
      <LogoWordmark size={40} />
      <h1 className={clsx(TITLE, 'mt-7 mb-6')}>Đăng nhập</h1>

      <form id="login-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {serverError && <ErrorBanner id="login-server-error" message={serverError} />}

        <Input
          id="login-email"
          type="text"
          label="Email / Tên đăng nhập"
          autoComplete="username"
          error={errors.email?.message}
          className={AUTOFILL}
          {...register('email')}
        />

        <Input
          id="login-password"
          type={showPassword ? 'text' : 'password'}
          label="Mật khẩu"
          autoComplete="current-password"
          error={errors.password?.message}
          className={AUTOFILL}
          rightSlot={
            <button
              type="button"
              id="toggle-password"
              onClick={() => setShowPassword(!showPassword)}
              className="flex items-center transition-opacity hover:opacity-70"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          }
          {...register('password')}
        />

        <Button id="login-submit-btn" type="submit" size="lg" fullWidth isLoading={isLoading} className="mt-2">
          {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>

        <button
          type="button"
          id="forgot-password-link"
          onClick={onForgotPassword}
          className="self-center text-[14px] font-medium text-brand transition-opacity hover:opacity-70"
        >
          Quên mật khẩu?
        </button>
      </form>
    </>
  );
}

// ============================================================
// OtpStep - xác thực OTP thiết bị mới (ngay trên thẻ, không chuyển trang)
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

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent) => {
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
      <button
        type="button"
        id="otp-back-btn"
        onClick={onBack}
        aria-label="Quay lại"
        className="-ml-1 grid h-9 w-9 place-items-center rounded-full bg-accent text-main transition-transform duration-200 ease-expo active:scale-90"
      >
        <Icon name="chevronLeft" size={20} />
      </button>

      <h1 className={clsx(TITLE, 'mt-6')}>Xác thực thiết bị</h1>
      <p className="mt-1.5 mb-6 text-[15px] leading-relaxed text-pretty text-muted">
        Nhập mã {OTP_LENGTH} chữ số vừa gửi đến email của bạn.
      </p>

      <div className="flex flex-col gap-4">
        <div className="flex gap-2.5" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => { inputRefs.current[index] = el; }}
              id={`otp-box-${index}`}
              type="text"
              inputMode="numeric"
              maxLength={1}
              aria-label={`Chữ số ${index + 1}`}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className={cn(
                CONTROL,
                'h-14 min-w-0 flex-1 px-0 text-center text-[22px] font-semibold',
                digit && 'outline-brand/30',
              )}
            />
          ))}
        </div>

        {serverError && <ErrorBanner id="otp-server-error" message={serverError} />}

        <Button
          id="otp-submit-btn"
          size="lg"
          fullWidth
          disabled={!canSubmit}
          isLoading={isLoading}
          onClick={() => onVerify(joined)}
          className="mt-2"
        >
          {isLoading ? 'Đang xác thực...' : 'Xác nhận'}
        </Button>
      </div>
    </>
  );
}

function ErrorBanner({ id, message }: { id: string; message: string }) {
  return (
    <div
      id={id}
      role="alert"
      className="flex animate-scale-in items-start gap-2 rounded-field bg-danger/12 px-3 py-2.5 text-[14px] text-danger"
    >
      <Icon name="alert" size={18} className="mt-px shrink-0" />
      <span>{message}</span>
    </div>
  );
}
