import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@shared/store/auth.store';
import { PageLoader } from '@shared/ui/LoadingSpinner';
import { ROUTES } from '@shared/constants/api.constants';
import { LoginPage } from '@features/login/ui/LoginPage';
import { RegisterPage } from '@features/register/ui/RegisterPage';
import { DashboardPage } from '@features/dashboard/ui/DashboardPage';
import { ManualCheckinPage } from '@features/vehicle-checkin/ui/ManualCheckinPage';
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
  const { isAuthenticated, isInitialized } = useAuthStore();

  if (!isInitialized) return <PageLoader />;
  if (isAuthenticated) return <Navigate to={ROUTES.DASHBOARD} replace />;
  return <>{children}</>;
}

// ============================================================
// App Router
// ============================================================
export function AppRouter() {
  return (
    <Routes>
      {/* Default redirect */}
      <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.DASHBOARD} replace />} />

      {/* Public routes */}
      <Route
        path={ROUTES.LOGIN}
        element={
          <PublicOnlyRoute>
            <LoginPage />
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

      {/* Protected routes */}
      <Route
        path={ROUTES.DASHBOARD}
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path={ROUTES.VEHICLE_CHECKIN}
        element={
          <ProtectedRoute>
            <ManualCheckinPage />
          </ProtectedRoute>
        }
      />

      {/* Error routes */}
      <Route path="/403" element={<ErrorPage variant="403" />} />
      <Route path="/500" element={<ErrorPage variant="500" />} />
      <Route path={ROUTES.ERROR} element={<ErrorPage variant="unknown" />} />

      {/* 404 - catch all */}
      <Route path={ROUTES.NOT_FOUND} element={<NotFoundPage />} />
    </Routes>
  );
}
