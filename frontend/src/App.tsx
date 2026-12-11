import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AppRouter } from './routes/AppRouter';

function AppWithAuth() {
  const { showToast } = useToast();
  const handleSessionExpired = useCallback(() => {
    showToast('Your session expired. Please sign in again.', 'info');
  }, [showToast]);

  return (
    <AuthProvider onSessionExpired={handleSessionExpired}>
      <CityProvider>
        <BrowserRouter>
          <AppRouter />
        </BrowserRouter>
      </CityProvider>
    </AuthProvider>
  );
}

export function App() {
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: 30_000,
          },
        },
      }),
    [],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AppWithAuth />
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
