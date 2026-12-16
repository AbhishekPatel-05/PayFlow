import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AppLayout } from '@/components/layout/AppLayout';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Dashboard } from '@/pages/Dashboard';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <AppLayout>
          <ErrorBoundary>
            <Dashboard />
          </ErrorBoundary>
        </AppLayout>

        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: 'font-sans',
          }}
        />
      </TooltipProvider>
    </MotionConfig>
  );
}

export default App;
