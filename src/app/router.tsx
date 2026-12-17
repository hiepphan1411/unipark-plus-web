import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@shared/store/auth.store';
import { PageLoader } from '@shared/ui/LoadingSpinner';
import { AppShell } from '@shared/ui/layout';
import { ROUTES } from '@shared/constants/api.constants';
import { NAV_GROUPS, SCREENS, useVisibleScreens } from './navigation';
import type { ScreenConfig } from './navigation';
import { LoginPage } from '@features/login/ui/LoginPage';
import { ForgotPasswordPage } from '@features/login/ui/ForgotPasswordPage';
import { RegisterPage } from '@features/register/ui/RegisterPage';
import { ErrorPage, NotFoundPage } from '@features/error/ui/ErrorPage';
import { GuardShiftNotice } from '@features/shifts/ui/GuardShiftNotice';
import { isStaffRole, UserRole } from '@shared/models/user.model';
import { authService } from '@shared/services/auth.service';
import { useStaffRealtime } from '@shared/hooks/use-staff-realtime';
import { StaffAlertStack } from '@shared/ui/StaffAlertStack';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitialized, user, clearAuth } = useAuthStore();
  // Phiên đã lưu từ trước khi có chặn vai trò (hoặc vai trò vừa bị đổi) cũng phải ra ngoài
  const notStaff = isAuthenticated && !!user && !isStaffRole(user.role);

  useEffect(() => {
    if (!notStaff) return;
    void authService
      .logout()
      .catch(() => undefined)
      .finally(clearAuth);
  }, [notStaff, clearAuth]);

  if (!isInitialized || notStaff) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  return <>{children}</>;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitialized } = useAuthStore();

  if (!isInitialized) return <PageLoader />;
  if (isAuthenticated) return <Navigate to={ROUTES.DASHBOARD} replace />;
  return <>{children}</>;
}

function ScreenRoute({ screen }: { screen: ScreenConfig }) {
  const role = useAuthStore((s) => s.user?.role);

  if (screen.roles && (!role || !screen.roles.includes(role))) {
    return <Navigate to="/403" replace />;
  }

  return <>{screen.element}</>;
}

function ProtectedShell() {
  const user = useAuthStore((s) => s.user);
  const visibleScreens = useVisibleScreens();
  useStaffRealtime(isStaffRole(user?.role));
  const source = user?.fullName ?? user?.email ?? 'UniPark';

  // Lấy 2 chữ cái đầu của tên (hoặc 2 ký tự đầu email) cho avatar command bar
  const initials = source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <ProtectedRoute>
      <AppShell screens={visibleScreens} groups={NAV_GROUPS} userInitials={initials} />
      {user?.role === UserRole.SECURITY && <GuardShiftNotice />}
      <StaffAlertStack />
    </ProtectedRoute>
  );
}

export function AppRouter() {
  return (
    <Routes>
      {/* Default redirect */}
      <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.DASHBOARD} replace />} />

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
          <Route key={screen.id} path={screen.path} element={<ScreenRoute screen={screen} />} />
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
