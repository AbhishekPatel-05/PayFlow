import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RetryButtonProps {
  attemptCount: number;
  maxAttempts: number;
  isProcessing: boolean;
  onRetry: () => Promise<void>;
}

export function RetryButton({
  attemptCount,
  maxAttempts,
  isProcessing,
  onRetry,
}: RetryButtonProps) {
  const remainingAttempts = Math.max(0, maxAttempts - attemptCount);
  const isDisabled = remainingAttempts === 0 || isProcessing;

  return (
    <Button
      type="button"
      size="lg"
      disabled={isDisabled}
      aria-disabled={isDisabled}
      onClick={() => void onRetry()}
      className="payflow-gradient-btn h-12 flex-1 rounded-xl text-sm font-semibold text-white sm:text-base"
    >
      <RefreshCw className={isProcessing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
      <span>
        {remainingAttempts > 0
          ? `Retry Payment (${remainingAttempts} ${
              remainingAttempts === 1 ? 'retry' : 'retries'
            } left)`
          : `Retry Limit Reached (${attemptCount}/${maxAttempts})`}
      </span>
    </Button>
  );
}
