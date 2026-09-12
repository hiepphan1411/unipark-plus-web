import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  Leaf,
  Search,
  CheckCircle2,
  RotateCcw,
  KeyRound,
} from 'lucide-react';
import { useForgotPassword } from '../libs/use-forgot-password';
import { Input } from '@shared/ui/Input';
import { ROUTES } from '@shared/constants/api.constants';
import { ROLE_LABELS } from '@shared/models/user.model';
import type { UserRole } from '@shared/models/user.model';

const OTP_LENGTH = 6;
const TOTAL_STEPS = 4;
const STEP_LABELS: Record<string, string> = {
  email: 'Tìm tài khoản',
  accounts: 'Chọn tài khoản',
  otp: 'Xác thực OTP',
  password: 'Đặt mật khẩu',
};

// ============================================================
// ForgotPasswordPage - 4-step password reset flow
// ============================================================
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const {
    state,
    clearError,
    handleLookup,
    handleSendOtp,
    handleResendOtp,
    handleOtpConfirmed,
    handleCompleteReset,
    goToEmail,
    goToAccounts,
    goToOtp,
    setSelectedRef,
  } = useForgotPassword();

  const stepIndex = ['email', 'accounts', 'otp', 'password'].indexOf(state.step) + 1;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg-page)' }}>
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b"
        style={{ borderColor: 'var(--color-border-subtle)', background: 'var(--color-bg-card)' }}
      >
        <button
          type="button"
          id="back-to-login-btn"
          onClick={() => navigate(ROUTES.LOGIN)}
          className="flex items-center gap-2 text-sm font-medium transition-opacity hover:opacity-70"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <ArrowLeft className="w-4 h-4" />
          Đăng nhập
        </button>

        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
          <span className="font-semibold text-sm" style={{ color: 'var(--color-text-main)' }}>
            UniPark Plus
          </span>
        </div>
      </div>

      {/* Progress indicator */}
      <div
        className="px-6 py-3 flex items-center gap-3"
        style={{ borderBottom: '1px solid var(--color-border-subtle)', background: 'var(--color-bg-card)' }}
      >
        {Array.from({ length: TOTAL_STEPS }, (_, i) => {
          const stepNum = i + 1;
          const isDone = stepNum < stepIndex;
          const isActive = stepNum === stepIndex;
          return (
            <div key={i} className="flex items-center gap-2">
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all"
                style={{
                  background: isDone
                    ? 'var(--color-success)'
                    : isActive
                      ? 'var(--color-primary)'
                      : 'var(--color-border-subtle)',
                  color: isDone || isActive ? 'white' : 'var(--color-text-muted)',
                }}
              >
                {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : stepNum}
              </div>
              <span
                className="text-xs font-medium hidden sm:block"
                style={{ color: isActive ? 'var(--color-text-main)' : 'var(--color-text-muted)' }}
              >
                {STEP_LABELS[['email', 'accounts', 'otp', 'password'][i]]}
              </span>
              {i < TOTAL_STEPS - 1 && (
                <div
                  className="h-px flex-1 min-w-[20px]"
                  style={{
                    background: stepNum < stepIndex ? 'var(--color-success)' : 'var(--color-border-subtle)',
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 flex items-start justify-center p-6 pt-10">
        <div className="w-full max-w-sm animate-fade-in-up">
          {state.step === 'email' && (
            <EmailStep
              isBusy={state.isBusy}
              error={state.error}
              onLookup={handleLookup}
              clearError={clearError}
            />
          )}
          {state.step === 'accounts' && (
            <AccountsStep
              email={state.email}
              accounts={state.accounts}
              selectedRef={state.selectedRef}
              isBusy={state.isBusy}
              error={state.error}
              onSelect={setSelectedRef}
              onContinue={handleSendOtp}
              onBack={goToEmail}
            />
          )}
          {state.step === 'otp' && (
            <OtpStep
              maskedEmail={state.maskedEmail}
              isBusy={state.isBusy}
              error={state.error}
              onConfirm={handleOtpConfirmed}
              onResend={handleResendOtp}
              onBack={goToAccounts}
              clearError={clearError}
            />
          )}
          {state.step === 'password' && (
            <PasswordStep
              isBusy={state.isBusy}
              error={state.error}
              onSubmit={handleCompleteReset}
              onBack={goToOtp}
              clearError={clearError}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// EmailStep — bước 1: nhập email tìm tài khoản
// ============================================================
function EmailStep({
  isBusy,
  error,
  onLookup,
  clearError,
}: {
  isBusy: boolean;
  error: string | null;
  onLookup: (email: string) => void;
  clearError: () => void;
}) {
  const [email, setEmail] = useState('');

  const canSubmit = email.trim().length > 0 && !isBusy;

  return (
    <>
      <div className="mb-8">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
          style={{ background: 'var(--color-primary-alpha)' }}
        >
          <Search className="w-6 h-6" style={{ color: 'var(--color-primary)' }} />
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-main)' }}>
          Tìm tài khoản
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Nhập địa chỉ email của bạn để tìm tài khoản cần khôi phục mật khẩu.
        </p>
      </div>

      {error && <ErrorBanner id="email-step-error" message={error} />}

      <div className="flex flex-col gap-4">
        <Input
          id="forgot-email"
          type="email"
          label="Email"
          placeholder="email@unipark.edu.vn"
          autoComplete="email"
          leftIcon={<Mail className="w-4 h-4" />}
          value={email}
          onChange={(e) => { setEmail(e.target.value); clearError(); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) onLookup(email); }}
        />

        <button
          type="button"
          id="email-step-submit"
          className="btn btn-primary flex items-center justify-center gap-2"
          disabled={!canSubmit}
          onClick={() => onLookup(email)}
        >
          {isBusy ? <Spinner /> : <><Search className="w-4 h-4" />Tiếp tục</>}
        </button>
      </div>
    </>
  );
}

// ============================================================
// AccountsStep — bước 2: chọn tài khoản
// ============================================================
function AccountsStep({
  email,
  accounts,
  selectedRef,
  isBusy,
  error,
  onSelect,
  onContinue,
  onBack,
}: {
  email: string;
  accounts: { accountRef: string; fullName: string | null; maskedEmail: string; role: UserRole }[];
  selectedRef: string | null;
  isBusy: boolean;
  error: string | null;
  onSelect: (ref: string) => void;
  onContinue: () => void;
  onBack: () => void;
}) {
  const isEmpty = accounts.length === 0;

  return (
    <>
      <BackButton onClick={onBack} />

      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-main)' }}>
          {isEmpty ? 'Không tìm thấy' : 'Chọn tài khoản'}
        </h1>
        {!isEmpty && (
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Chọn tài khoản bạn muốn khôi phục mật khẩu.
          </p>
        )}
      </div>

      {isEmpty ? (
        <div
          className="flex flex-col items-center gap-3 p-6 rounded-xl text-center"
          style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border-subtle)' }}
        >
          <Search className="w-8 h-8" style={{ color: 'var(--color-text-muted)' }} />
          <p className="font-medium" style={{ color: 'var(--color-text-main)' }}>
            Không tìm thấy tài khoản
          </p>
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{email}</p>
          <button
            type="button"
            id="try-another-email-btn"
            className="btn btn-secondary text-sm mt-1"
            onClick={onBack}
          >
            Thử email khác
          </button>
        </div>
      ) : (
        <>
          {error && <ErrorBanner id="accounts-step-error" message={error} />}

          <div className="flex flex-col gap-2.5 mb-5">
            {accounts.map((acc) => {
              const isSelected = selectedRef === acc.accountRef;
              const initials = (acc.fullName ?? acc.maskedEmail)
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              return (
                <button
                  key={acc.accountRef}
                  type="button"
                  id={`account-option-${acc.accountRef}`}
                  onClick={() => onSelect(acc.accountRef)}
                  className="flex items-center gap-3 p-3 rounded-xl text-left transition-all"
                  style={{
                    background: isSelected ? 'var(--color-primary-alpha)' : 'var(--color-bg-card)',
                    border: `1.5px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border-subtle)'}`,
                  }}
                >
                  {/* Avatar */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                    style={{ background: 'var(--color-primary-alpha)', color: 'var(--color-primary)' }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm leading-tight" style={{ color: 'var(--color-text-main)' }}>
                      {acc.fullName ?? acc.maskedEmail}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                      {acc.maskedEmail}
                    </p>
                  </div>
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded-full shrink-0"
                    style={{ background: 'var(--color-primary-alpha)', color: 'var(--color-primary)' }}
                  >
                    {ROLE_LABELS[acc.role]}
                  </span>
                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            id="accounts-step-submit"
            className="btn btn-primary flex items-center justify-center gap-2"
            disabled={!selectedRef || isBusy}
            onClick={onContinue}
          >
            {isBusy ? <Spinner /> : 'Gửi mã xác thực'}
          </button>
        </>
      )}
    </>
  );
}

// ============================================================
// OtpStep — bước 3: nhập mã OTP
// ============================================================
function OtpStep({
  maskedEmail,
  isBusy,
  error,
  onConfirm,
  onResend,
  onBack,
  clearError,
}: {
  maskedEmail: string;
  isBusy: boolean;
  error: string | null;
  onConfirm: (otp: string) => void;
  onResend: () => void;
  onBack: () => void;
  clearError: () => void;
}) {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [countdown, setCountdown] = useState(60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    clearError();
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < OTP_LENGTH - 1) inputRefs.current[index + 1]?.focus();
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
    inputRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleResend = () => {
    onResend();
    setCountdown(60);
    setOtp(Array(OTP_LENGTH).fill(''));
    clearError();
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  };

  const joined = otp.join('');
  const canSubmit = joined.length === OTP_LENGTH && !isBusy;

  return (
    <>
      <BackButton onClick={onBack} />

      <div className="mb-8">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
          style={{ background: 'var(--color-primary-alpha)' }}
        >
          <KeyRound className="w-6 h-6" style={{ color: 'var(--color-primary)' }} />
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-main)' }}>
          Nhập mã xác thực
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Mã gồm <span className="font-semibold">{OTP_LENGTH} chữ số</span> đã được gửi đến{' '}
          <span className="font-semibold" style={{ color: 'var(--color-text-main)' }}>
            {maskedEmail}
          </span>
        </p>
      </div>

      {/* OTP boxes */}
      <div className="flex gap-2.5 mb-4" onPaste={handlePaste}>
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el; }}
            id={`forgot-otp-box-${index}`}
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

      {error && <ErrorBanner id="otp-step-error" message={error} className="mb-4" />}

      {/* Resend */}
      <div className="flex items-center justify-center mb-5">
        {countdown > 0 ? (
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            Gửi lại sau{' '}
            <span className="font-semibold" style={{ color: 'var(--color-primary)' }}>
              {countdown}s
            </span>
          </p>
        ) : (
          <button
            type="button"
            id="otp-resend-btn"
            className="flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-70"
            style={{ color: 'var(--color-primary)' }}
            onClick={handleResend}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Gửi lại mã
          </button>
        )}
      </div>

      <button
        type="button"
        id="otp-step-submit"
        className="btn btn-primary flex items-center justify-center gap-2"
        disabled={!canSubmit}
        onClick={() => onConfirm(joined)}
      >
        {isBusy ? <Spinner /> : 'Tiếp tục'}
      </button>
    </>
  );
}

// ============================================================
// PasswordStep — bước 4: đặt mật khẩu mới
// ============================================================
function PasswordStep({
  isBusy,
  error,
  onSubmit,
  onBack,
  clearError,
}: {
  isBusy: boolean;
  error: string | null;
  onSubmit: (newPassword: string, confirmPassword: string) => void;
  onBack: () => void;
  clearError: () => void;
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);

  const canSubmit = password.length >= 8 && confirm.length > 0 && !isBusy;

  return (
    <>
      <BackButton onClick={onBack} />

      <div className="mb-8">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
          style={{ background: 'var(--color-primary-alpha)' }}
        >
          <Lock className="w-6 h-6" style={{ color: 'var(--color-primary)' }} />
        </div>
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--color-text-main)' }}>
          Đặt mật khẩu mới
        </h1>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          Mật khẩu phải có ít nhất 8 ký tự.
        </p>
      </div>

      {error && <ErrorBanner id="password-step-error" message={error} />}

      <div className="flex flex-col gap-4">
        <Input
          id="new-password"
          type={showPass ? 'text' : 'password'}
          label="Mật khẩu mới"
          placeholder="••••••••"
          autoComplete="new-password"
          leftIcon={<Lock className="w-4 h-4" />}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="flex items-center transition-opacity hover:opacity-70"
              style={{ cursor: 'pointer' }}
              aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
          value={password}
          onChange={(e) => { setPassword(e.target.value); clearError(); }}
        />

        <Input
          id="confirm-password"
          type={showPass ? 'text' : 'password'}
          label="Xác nhận mật khẩu"
          placeholder="••••••••"
          autoComplete="new-password"
          leftIcon={<Lock className="w-4 h-4" />}
          value={confirm}
          onChange={(e) => { setConfirm(e.target.value); clearError(); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && canSubmit) onSubmit(password, confirm); }}
        />

        <button
          type="button"
          id="password-step-submit"
          className="btn btn-primary flex items-center justify-center gap-2 mt-2"
          disabled={!canSubmit}
          onClick={() => onSubmit(password, confirm)}
        >
          {isBusy ? <Spinner /> : 'Đặt lại mật khẩu'}
        </button>
      </div>
    </>
  );
}

// ============================================================
// Shared mini-components
// ============================================================

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 text-sm mb-6 transition-opacity hover:opacity-70"
      style={{ color: 'var(--color-text-muted)' }}
    >
      <ArrowLeft className="w-4 h-4" />
      Quay lại
    </button>
  );
}

function ErrorBanner({ id, message, className = 'mb-4' }: { id: string; message: string; className?: string }) {
  return (
    <div
      id={id}
      className={`flex items-start gap-2.5 p-3 rounded-lg text-sm animate-scale-in ${className}`}
      style={{
        background: 'var(--color-danger-alpha)',
        border: '1px solid rgba(239,68,68,0.2)',
        color: 'var(--color-danger)',
      }}
      role="alert"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}

function Spinner() {
  return (
    <span
      className="w-4 h-4 rounded-full animate-spin shrink-0"
      style={{ border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white' }}
    />
  );
}
