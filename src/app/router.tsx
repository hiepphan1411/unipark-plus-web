import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@shared/store/auth.store';
import { PageLoader } from '@shared/ui/LoadingSpinner';
import { AppShell } from '@shared/ui/layout';
import type { UserRole } from '@shared/models/user.model';
import { ROUTES } from '@shared/constants/api.constants';
import { SCREENS } from './navigation';
import { LoginPage } from '@features/login/ui/LoginPage';
import { ForgotPasswordPage } from '@features/login/ui/ForgotPasswordPage';
import { RegisterPage } from '@features/register/ui/RegisterPage';
import { ErrorPage, NotFoundPage } from '@features/error/ui/ErrorPage';

// ============================================================
// Route Guards
// ============================================================
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitialized } = useAuthStore();

  if (!isInitialized) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitialized, user } = useAuthStore();

  if (!isInitialized) return <PageLoader />;
  if (isAuthenticated) {
    if (user?.role === 'admin') return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
    if (user?.role === 'security') return <Navigate to={ROUTES.GUARD_DASHBOARD} replace />;
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }
  return <>{children}</>;
}

function RootRedirect() {
  const { user, isAuthenticated, isInitialized } = useAuthStore();

  if (!isInitialized) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;

  if (user?.role === 'admin') return <Navigate to={ROUTES.ADMIN_DASHBOARD} replace />;
  if (user?.role === 'security') return <Navigate to={ROUTES.GUARD_DASHBOARD} replace />;
  return <Navigate to={ROUTES.DASHBOARD} replace />;
}

function RoleGuard({ roles, children }: { roles?: UserRole[]; children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);

  if (!roles || roles.length === 0) return <>{children}</>;

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return <>{children}</>;
}

// ============================================================
// Shell layout route - bọc toàn bộ màn đã đăng nhập
// ============================================================
function ProtectedShell() {
  const user = useAuthStore((s) => s.user);
  const source = user?.fullName ?? user?.email ?? 'UniPark';

  // Lấy 2 chữ cái đầu của tên (hoặc 2 ký tự đầu email) cho avatar command bar
  const initials = source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const allowedScreens = SCREENS.filter((s) => !s.roles || (user && s.roles.includes(user.role)));

  return (
    <ProtectedRoute>
      <AppShell screens={allowedScreens} userInitials={initials} />
    </ProtectedRoute>
  );
}

// ============================================================
// App Router
// ============================================================
export function AppRouter() {
  return (
    <Routes>
      {/* Default redirect */}
      <Route path={ROUTES.HOME} element={<RootRedirect />} />

      {/* Public routes - không có shell */}
      <Route
        path={ROUTES.LOGIN}
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        path={ROUTES.FORGOT_PASSWORD}
        element={
          <PublicOnlyRoute>
            <ForgotPasswordPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        path={ROUTES.REGISTER}
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      {/* Protected routes - sinh từ SCREENS, xem src/app/navigation.tsx */}
      <Route element={<ProtectedShell />}>
        {SCREENS.map((screen) => (
          <Route
            key={screen.id}
            path={screen.path}
            element={
              <RoleGuard roles={screen.roles}>
                {screen.element}
              </RoleGuard>
            }
          />
        ))}
      </Route>

      {/* Error routes */}
      <Route path="/403" element={<ErrorPage variant="403" />} />
      <Route path="/500" element={<ErrorPage variant="500" />} />
      <Route path={ROUTES.ERROR} element={<ErrorPage variant="unknown" />} />

      {/* 404 - catch all */}
      <Route path={ROUTES.NOT_FOUND} element={<NotFoundPage />} />
    </Routes>
  );
}
