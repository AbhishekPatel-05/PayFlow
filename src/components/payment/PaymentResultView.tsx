import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ClockAlert,
  Loader2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CardNetworkBadge } from '@/components/payment/CardNetworkBadge';
import { RetryButton } from '@/components/payment/RetryButton';
import { TransactionIdDisplay } from '@/components/payment/TransactionIdDisplay';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CLIENT_TIMEOUT_MS } from '@/services/mockGateway';
import type {
  CurrentTransactionSummary,
  PaymentLifecycleStatus,
} from '@/types/payment';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currencyFormatting';

interface PaymentResultViewProps {
  paymentStatus: PaymentLifecycleStatus;
  currentTransaction: CurrentTransactionSummary | null;
  attemptCount: number;
  maxAttempts: number;
  onRetry: () => Promise<void>;
  onReset: (options?: { resetForm?: boolean }) => void;
}

export function PaymentResultView({
  paymentStatus,
  currentTransaction,
  attemptCount,
  maxAttempts,
  onRetry,
  onReset,
}: PaymentResultViewProps) {

  const panelRef = useRef<HTMLDivElement>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (paymentStatus !== 'IDLE') {
      panelRef.current?.focus();
    }
  }, [paymentStatus]);

  useEffect(() => {
    if (paymentStatus !== 'PROCESSING') {
      setElapsedMs(0);
      return;
    }

    const startedAt = Date.now();
    setElapsedMs(0);

    const timerId = globalThis.setInterval(() => {
      setElapsedMs(Math.min(Date.now() - startedAt, CLIENT_TIMEOUT_MS));
    }, 100);

    return () => globalThis.clearInterval(timerId);
  }, [paymentStatus, attemptCount]);

  if (paymentStatus === 'IDLE' || !currentTransaction) {
    return null;
  }

  const remainingRetries = Math.max(0, maxAttempts - attemptCount);
  const isRetryExhausted =
    (paymentStatus === 'FAILED' || paymentStatus === 'TIMEOUT') &&
    remainingRetries === 0;
  const elapsedSeconds = (elapsedMs / 1000).toFixed(1);
  const progressPct = Math.min(
    100,
    Math.round((elapsedMs / CLIENT_TIMEOUT_MS) * 100)
  );

  return (
    <Card
      ref={panelRef}
      tabIndex={-1}
      role="region"
      aria-live="polite"
      aria-label="Payment lifecycle status"
      className="overflow-hidden border-[#E8E8F4] bg-white shadow-[0_12px_34px_-18px_rgba(23,33,61,0.14)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
    >
      {/* Top Semantic Bar */}
      <div
        aria-hidden="true"
        className={cn(
          'h-1.5 w-full',
          paymentStatus === 'PROCESSING' &&
            'bg-gradient-to-r from-[#6257F5] via-[#8B5CF6] to-[#22D3EE]',
          paymentStatus === 'SUCCESS' &&
            'bg-gradient-to-r from-emerald-400 to-[#10B981]',
          paymentStatus === 'FAILED' &&
            'bg-gradient-to-r from-rose-500 to-[#EF4444]',
          paymentStatus === 'TIMEOUT' &&
            'bg-gradient-to-r from-amber-400 to-[#F59E0B]'
        )}
      />

      <CardContent className="p-5 sm:p-7">
        {/* Attempt & Card Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3F3FB] pb-4">
          <div className="flex items-center gap-2">
            <Badge
              variant={
                paymentStatus === 'PROCESSING'
                  ? 'processing'
                  : paymentStatus === 'SUCCESS'
                    ? 'success'
                    : paymentStatus === 'TIMEOUT'
                      ? 'warning'
                      : 'danger'
              }
            >
              Attempt {attemptCount} of {maxAttempts}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <CardNetworkBadge network={currentTransaction.cardNetwork} />
            <span className="font-mono text-xs font-medium text-[#566176] tabular-nums">
              •••• {currentTransaction.cardLast4}
            </span>
          </div>
        </div>

        {/* PROCESSING STATE */}
        {paymentStatus === 'PROCESSING' ? (
          <motion.div
            key="processing-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-6 py-6 text-center"
          >
            <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.18, 1], opacity: [0.4, 0.15, 0.4] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-[#6257F5]/20"
              />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6257F5] to-[#8B5CF6] text-white shadow-[0_12px_28px_-8px_rgba(98,87,245,0.6)]">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[#17213D]">
                Processing Payment...
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#566176]">
                Authorizing your transaction with the simulated gateway. Please wait
                while we verify card approval.
              </p>
            </div>

            <div className="mx-auto max-w-sm space-y-2 rounded-2xl border border-[#E8E8F4] bg-[#F7F7FF] p-4 text-left">
              <div className="flex items-center justify-between text-xs font-semibold text-[#566176]">
                <span>6.0s Timeout Guard</span>
                <span className="font-mono text-[#6257F5] tabular-nums">
                  {elapsedSeconds}s / 6.0s
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8E8F4]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6257F5] via-[#8B5CF6] to-[#22D3EE] transition-all duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[#566176]">Amount</span>
                <span className="font-semibold text-[#17213D] tabular-nums">
                  {formatCurrency(
                    currentTransaction.amount,
                    currentTransaction.currency
                  )}
                </span>
              </div>
            </div>

            <div className="flex justify-center">
              <TransactionIdDisplay transactionId={currentTransaction.transactionId} />
            </div>
          </motion.div>
        ) : null}

        {/* SUCCESS STATE */}
        {paymentStatus === 'SUCCESS' ? (
          <motion.div
            key="success-view"
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-6 py-4"
          >
            <div className="flex flex-col items-center space-y-3 text-center">
              <motion.div
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#10B981]/12 text-[#10B981] ring-4 ring-[#10B981]/15"
              >
                <CheckCircle2 className="h-9 w-9" />
              </motion.div>

              <div>
                <h2 className="text-xl font-bold text-[#17213D]">
                  Payment Successful
                </h2>
                <p className="mt-1 text-sm text-[#566176]">
                  Your simulated payment authorization has been confirmed.
                </p>
              </div>

              <p className="text-3xl font-bold tracking-tight text-[#17213D] tabular-nums">
                {formatCurrency(
                  currentTransaction.amount,
                  currentTransaction.currency
                )}
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#10B981]/25 bg-[#10B981]/5 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#566176]">Transaction ID</span>
                <TransactionIdDisplay
                  transactionId={currentTransaction.transactionId}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#566176]">Amount &amp; Currency</span>
                <span className="font-semibold text-[#17213D] tabular-nums">
                  {formatCurrency(
                    currentTransaction.amount,
                    currentTransaction.currency
                  )}{' '}
                  ({currentTransaction.currency})
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#566176]">Timestamp</span>
                <span className="text-xs font-medium text-[#17213D] tabular-nums">
                  {format(
                    new Date(currentTransaction.timestamp),
                    'MMM d, yyyy · h:mm:ss a'
                  )}
                </span>
              </div>

              {currentTransaction.authCode ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#566176]">Authorization Code</span>
                  <span className="font-mono text-xs font-semibold text-[#0F8A61]">
                    {currentTransaction.authCode}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] px-3.5 py-2.5 text-xs text-[#566176]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" />
              <span>Simulation complete — no real funds were transferred.</span>
            </div>

            <Button
              type="button"
              size="lg"
              onClick={() => onReset({ resetForm: true })}
              className="payflow-gradient-btn h-12 w-full rounded-xl text-base font-semibold text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Return to Payment Form</span>
            </Button>
          </motion.div>
        ) : null}

        {/* FAILED OR TIMEOUT STATE */}
        {paymentStatus === 'FAILED' || paymentStatus === 'TIMEOUT' ? (
          <motion.div
            key={paymentStatus}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
            className="space-y-6 py-4"
          >
            <div className="flex flex-col items-center space-y-3 text-center">
              <div
                className={cn(
                  'flex h-16 w-16 items-center justify-center rounded-2xl ring-4',
                  paymentStatus === 'TIMEOUT'
                    ? 'bg-[#F59E0B]/12 text-[#D97706] ring-[#F59E0B]/20'
                    : 'bg-[#EF4444]/12 text-[#EF4444] ring-[#EF4444]/20'
                )}
              >
                {paymentStatus === 'TIMEOUT' ? (
                  <ClockAlert className="h-9 w-9" />
                ) : (
                  <XCircle className="h-9 w-9" />
                )}
              </div>

              <div>
                <h2 className="text-xl font-bold text-[#17213D]">
                  {isRetryExhausted
                    ? 'Payment Failed — Max Attempts Reached'
                    : paymentStatus === 'TIMEOUT'
                      ? 'Gateway Request Timed Out'
                      : 'Payment Failed'}
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[#566176]">
                  {currentTransaction.failureReason ??
                    'The payment gateway could not complete your request.'}
                </p>
              </div>
            </div>

            <div
              className={cn(
                'space-y-3 rounded-2xl border p-4 text-sm',
                paymentStatus === 'TIMEOUT'
                  ? 'border-[#F59E0B]/30 bg-[#F59E0B]/6'
                  : 'border-[#EF4444]/25 bg-[#EF4444]/5'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#566176]">Transaction ID (reused on retry)</span>
                <TransactionIdDisplay
                  transactionId={currentTransaction.transactionId}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#566176]">Amount</span>
                <span className="font-semibold text-[#17213D] tabular-nums">
                  {formatCurrency(
                    currentTransaction.amount,
                    currentTransaction.currency
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[#566176]">Remaining Retries</span>
                <span className="text-xs font-semibold text-[#17213D]">
                  {remainingRetries > 0
                    ? `${remainingRetries} of ${maxAttempts} attempts remaining`
                    : '0 retries remaining (3/3 used)'}
                </span>
              </div>
            </div>

            {isRetryExhausted ? (
              <div className="space-y-3">
                <p className="rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/8 px-4 py-3 text-xs font-medium text-[#B91C1C]">
                  Maximum of 3 attempts reached for this transaction ID. Retry has
                  been disabled. Start a new payment to try again.
                </p>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => onReset({ resetForm: true })}
                    className="payflow-gradient-btn h-12 flex-1 rounded-xl text-base font-semibold text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Start New Payment</span>
                  </Button>
                  <RetryButton
                    attemptCount={attemptCount}
                    maxAttempts={maxAttempts}
                    isProcessing={false}
                    onRetry={onRetry}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <RetryButton
                  attemptCount={attemptCount}
                  maxAttempts={maxAttempts}
                  isProcessing={false}
                  onRetry={onRetry}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => onReset({ resetForm: false })}
                  className="h-12 rounded-xl"
                >
                  <span>Edit Payment Details</span>
                </Button>
              </div>
            )}
          </motion.div>
        ) : null}
      </CardContent>
    </Card>
  );
}
