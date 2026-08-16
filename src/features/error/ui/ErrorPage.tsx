import { useNavigate } from 'react-router-dom';
import {
  Home,
  RefreshCw,
  ChevronLeft,
  AlertTriangle,
  MessageCircleQuestion,
} from 'lucide-react';
import type { ErrorVariant } from '../models/error.model';
import { ERROR_CONFIGS } from '../models/error.model';
import { ROUTES } from '@shared/constants/api.constants';

// ============================================================
// ErrorPage Component – handles 404 | 403 | 500 | network | unknown
// ============================================================
interface ErrorPageProps {
  variant?: ErrorVariant;
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorPage({
  variant = '404',
  title,
  description,
  onRetry,
}: ErrorPageProps) {
  const navigate = useNavigate();
  const config = ERROR_CONFIGS[variant];
  const { Icon } = config;

  const displayTitle = title ?? config.title;
  const displayDescription = description ?? config.description;

  const handleGoHome = () => navigate(ROUTES.HOME, { replace: true });
  const handleGoBack = () => navigate(-1);
  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.reload();
    }
  };

  const showRetry = variant === '500' || variant === 'network';

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden"
      style={{ background: 'var(--color-bg-page)' }}
    >
      {/* Background glow */}
      <div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full blur-3xl opacity-25 pointer-events-none"
        style={{ background: `radial-gradient(circle, ${config.accent}, transparent 65%)` }}
      />

      {/* Floating dots */}
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full opacity-20 pointer-events-none animate-float"
          style={{
            width: 6 + (i % 3) * 4,
            height: 6 + (i % 3) * 4,
            background: config.accent,
            left: `${12 + i * 17}%`,
            top: `${18 + (i % 3) * 22}%`,
            animationDelay: `${i * 0.6}s`,
            animationDuration: `${3 + i * 0.4}s`,
          }}
        />
      ))}

      {/* Main Card */}
      <div
        className="w-full max-w-lg p-10 text-center relative animate-fade-in-up"
        style={{
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border-subtle)',
          borderRadius: '20px',
          boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
        }}
      >
        {/* Icon container */}
        <div className="mb-6">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto animate-float"
            style={{
              background: config.accentAlpha,
              border: `1.5px solid ${config.accent}30`,
              boxShadow: `0 8px 28px ${config.accent}20`,
            }}
          >
            <Icon
              className="w-9 h-9"
              style={{ color: config.accent }}
              strokeWidth={1.5}
            />
          </div>
        </div>

        {/* Error Code */}
        <div
          className="text-8xl font-black mb-2 leading-none select-none"
          style={{
            background: `linear-gradient(135deg, ${config.accent} 0%, ${config.accent}70 100%)`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          {config.code}
        </div>

        {/* Title */}
        <h1
          className="text-xl font-bold mb-3"
          style={{ color: 'var(--color-text-main)' }}
        >
          {displayTitle}
        </h1>

        {/* Description */}
        <p
          className="text-sm leading-relaxed mb-8 max-w-sm mx-auto"
          style={{ color: 'var(--color-text-muted)' }}
        >
          {displayDescription}
        </p>

        {/* Warning note for 403 */}
        {variant === '403' && (
          <div
            className="flex items-start gap-2.5 p-3.5 rounded-xl text-sm text-left mb-6 animate-scale-in animation-delay-200"
            style={{
              background: 'var(--color-warning-alpha)',
              border: '1px solid rgba(245,158,11,0.2)',
              color: 'var(--color-warning)',
            }}
            role="alert"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Nếu bạn nghĩ đây là nhầm lẫn, hãy đăng xuất và đăng nhập lại với tài khoản có quyền phù hợp.
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            id="error-go-home-btn"
            type="button"
            onClick={handleGoHome}
            className="btn btn-primary flex items-center justify-center gap-2"
            style={{ width: 'auto', padding: '0 1.5rem' }}
          >
            <Home className="w-4 h-4" />
            Về trang chủ
          </button>

          {showRetry && (
            <button
              id="error-retry-btn"
              type="button"
              onClick={handleRetry}
              className="btn btn-secondary flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Thử lại
            </button>
          )}

          <button
            id="error-go-back-btn"
            type="button"
            onClick={handleGoBack}
            className="btn btn-ghost flex items-center justify-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Quay lại
          </button>
        </div>

        {/* Support link */}
        <p
          className="flex items-center justify-center gap-1.5 text-xs mt-8 cursor-pointer"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <MessageCircleQuestion className="w-3.5 h-3.5" />
          Cần hỗ trợ?{' '}
          <span
            className="font-medium underline underline-offset-2"
            style={{ color: 'var(--color-primary)' }}
          >
            Liên hệ bộ phận kỹ thuật
          </span>
        </p>
      </div>
    </div>
  );
}

// ============================================================
// Shorthand exports
// ============================================================
export const NotFoundPage    = () => <ErrorPage variant="404" />;
export const ForbiddenPage   = () => <ErrorPage variant="403" />;
export const ServerErrorPage = () => <ErrorPage variant="500" />;
export const NetworkErrorPage = () => <ErrorPage variant="network" />;
