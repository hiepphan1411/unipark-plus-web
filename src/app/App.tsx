import { useEffect } from 'react';
import { AppProviders } from './providers';
import { AppRouter } from './router';
import { useAuthStore } from '@shared/store/auth.store';
import { useThemeStore } from '@shared/store/theme.store';

// ============================================================
// App Initializer - khởi động auth + theme khi mount
// ============================================================
function AppInitializer() {
  const initialize = useAuthStore((s) => s.initialize);
  const applyTheme = useThemeStore((s) => s.applyTheme);

  useEffect(() => {
    initialize();
    // Đảm bảo CSS vars được apply ngay (zustand persist có thể chậm 1 tick)
    applyTheme();
  }, [initialize, applyTheme]);

  return <AppRouter />;
}

// ============================================================
// Root App Component
// ============================================================
function App() {
  return (
    <AppProviders>
      <AppInitializer />
    </AppProviders>
  );
}

export default App;
