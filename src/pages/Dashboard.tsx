import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Layers, Wallet, XCircle } from 'lucide-react';
import { CardPreview } from '@/components/payment/CardPreview';
import { PaymentForm } from '@/components/payment/PaymentForm';
import { PaymentResultView } from '@/components/payment/PaymentResultView';
import { PaymentSummary } from '@/components/payment/PaymentSummary';
import { TransactionHistory } from '@/components/transactions/TransactionHistory';
import { usePaymentLifecycle } from '@/hooks/usePaymentLifecycle';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { PaymentFormValues, PaymentLifecycleStatus } from '@/types/payment';
import { detectCardNetwork } from '@/utils/cardDetection';
import { cn } from '@/utils/cn';
import { formatCurrency } from '@/utils/currencyFormatting';
import { calculateDashboardStats } from '@/utils/transactionStats';

const INITIAL_PREVIEW: PaymentFormValues = {
  cardholderName: '',
  cardNumber: '',
  expiryDate: '',
  cvv: '',
  amount: '',
  currency: 'INR',
};

const SESSION_STATUS_PILL: Record<
  PaymentLifecycleStatus,
  { label: string; dotClass: string }
> = {
  IDLE: { label: 'Environment: Simulation · Ready', dotClass: 'bg-[#10B981]' },
  PROCESSING: {
    label: 'Environment: Simulation · Processing...',
    dotClass: 'bg-[#6257F5] animate-pulse',
  },
  SUCCESS: {
    label: 'Environment: Simulation · Approved',
    dotClass: 'bg-[#10B981]',
  },
  FAILED: {
    label: 'Environment: Simulation · Declined',
    dotClass: 'bg-[#EF4444]',
  },
  TIMEOUT: {
    label: 'Environment: Simulation · Timed Out',
    dotClass: 'bg-[#F59E0B]',
  },
};

export function Dashboard() {
  const paymentStatus = usePayFlowStore((s) => s.paymentStatus);
  const currentTransaction = usePayFlowStore((s) => s.currentTransaction);
  const attemptCount = usePayFlowStore((s) => s.attemptCount);
  const maxAttempts = usePayFlowStore((s) => s.maxAttempts);
  const transactions = usePayFlowStore((s) => s.transactions);
  const hasLoadedTransactions = usePayFlowStore((s) => s.hasLoadedTransactions);
  const loadTransactions = usePayFlowStore((s) => s.loadTransactions);

  const { initiatePayment, retryCurrentPayment, resetCurrentPayment } =
    usePaymentLifecycle();

  const [previewValues, setPreviewValues] =
    useState<PaymentFormValues>(INITIAL_PREVIEW);

  useEffect(() => {
    if (!hasLoadedTransactions) {
      loadTransactions();
    }
  }, [hasLoadedTransactions, loadTransactions]);

  // Clear raw card number & CVV from preview state immediately once a payment succeeds
  useEffect(() => {
    if (paymentStatus === 'SUCCESS') {
      setPreviewValues(INITIAL_PREVIEW);
    }
  }, [paymentStatus]);

  const handlePreviewChange = useCallback((values: PaymentFormValues) => {
    setPreviewValues(values);
  }, []);

  const handleReset = useCallback(
    (options?: { resetForm?: boolean }) => {
      resetCurrentPayment(options);
      if (options?.resetForm) {
        setPreviewValues(INITIAL_PREVIEW);
      }
    },
    [resetCurrentPayment]
  );

  const stats = useMemo(
    () => calculateDashboardStats(transactions),
    [transactions]
  );
  const detectedNetwork = detectCardNetwork(previewValues.cardNumber);
  const isIdle = paymentStatus === 'IDLE';
  const sessionPill = SESSION_STATUS_PILL[paymentStatus];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Overview / Dashboard Header */}
      <motion.section
        id="overview"
        aria-labelledby="dashboard-greeting"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="scroll-mt-24 space-y-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1
              id="dashboard-greeting"
              className="text-2xl font-bold tracking-tight text-[#17213D] sm:text-3xl"
            >
              Good afternoon
            </h1>
            <p className="mt-1 text-sm text-[#566176] sm:text-base">
              Manage and process your payments securely.
            </p>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#E8E8F4] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#17213D] shadow-2xs">
            <span
              className={cn('h-2 w-2 rounded-full', sessionPill.dotClass)}
              aria-hidden="true"
            />
            <span>{sessionPill.label}</span>
          </div>
        </div>

        {/* Dynamic Dashboard Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="payflow-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#566176]">
                Total transactions
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#6257F5]/10 text-[#6257F5]">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#17213D] tabular-nums">
              {stats.totalTransactions}
            </p>
            <p className="mt-0.5 text-xs text-[#566176]">
              Recorded in local history
            </p>
          </div>

          <div className="payflow-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#566176]">
                Successful transactions
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#10B981]/12 text-[#10B981]">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#17213D] tabular-nums">
              {stats.successfulTransactions}
            </p>
            <p className="mt-0.5 text-xs text-[#566176]">
              Authorized payments
            </p>
          </div>

          <div className="payflow-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#566176]">
                Failed transactions
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EF4444]/10 text-[#EF4444]">
                <XCircle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#17213D] tabular-nums">
              {stats.failedTransactions}
            </p>
            <p className="mt-0.5 text-xs text-[#566176] tabular-nums">
              {stats.timedOutTransactions} timed out
            </p>
          </div>

          <div className="payflow-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#566176]">
                Successful volume
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0891B2]">
                <Wallet className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2.5 space-y-1 tabular-nums">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-[#566176]">INR</span>
                <span className="text-base font-bold text-[#17213D]">
                  {formatCurrency(stats.successfulVolumeByCurrency.INR, 'INR')}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-[#566176]">USD</span>
                <span className="text-base font-bold text-[#17213D]">
                  {formatCurrency(stats.successfulVolumeByCurrency.USD, 'USD')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Make Payment Section: Desktop = Form Left / Preview Right | Mobile = Preview Top / Form Below */}
      <motion.section
        id="payment"
        aria-label="Make payment"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.06 }}
        className="scroll-mt-24 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8"
      >
        {/* Mobile Top / Desktop Right Column */}
        <div className="order-1 space-y-5 lg:order-2 lg:col-span-5 lg:sticky lg:top-24">
          <CardPreview
            cardholderName={
              paymentStatus === 'SUCCESS' && currentTransaction
                ? currentTransaction.cardholderName
                : previewValues.cardholderName
            }
            cardNumber={
              paymentStatus === 'SUCCESS' ? '' : previewValues.cardNumber
            }
            expiryDate={
              paymentStatus === 'SUCCESS' ? '••/••' : previewValues.expiryDate
            }
            network={
              paymentStatus === 'SUCCESS' && currentTransaction
                ? currentTransaction.cardNetwork
                : detectedNetwork
            }
            maskedLast4={
              paymentStatus === 'SUCCESS' && currentTransaction
                ? currentTransaction.cardLast4
                : undefined
            }
          />

          <div className="hidden lg:block">
            <PaymentSummary
              amountInput={
                paymentStatus === 'SUCCESS' && currentTransaction
                  ? String(currentTransaction.amount)
                  : previewValues.amount
              }
              currency={
                paymentStatus === 'SUCCESS' && currentTransaction
                  ? currentTransaction.currency
                  : previewValues.currency
              }
            />
          </div>
        </div>

        {/* Mobile Below Preview / Desktop Left Column */}
        <div className="order-2 space-y-5 lg:order-1 lg:col-span-7">
          <div className={isIdle ? 'block' : 'hidden'} aria-hidden={!isIdle}>
            <PaymentForm
              onSubmitPayment={initiatePayment}
              onPreviewChange={handlePreviewChange}
            />
          </div>

          <AnimatePresence mode="wait">
            {!isIdle ? (
              <motion.div
                key="payment-result-panel"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <PaymentResultView
                  paymentStatus={paymentStatus}
                  currentTransaction={currentTransaction}
                  attemptCount={attemptCount}
                  maxAttempts={maxAttempts}
                  onRetry={retryCurrentPayment}
                  onReset={handleReset}
                />
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="block lg:hidden">
            <PaymentSummary
              amountInput={
                paymentStatus === 'SUCCESS' && currentTransaction
                  ? String(currentTransaction.amount)
                  : previewValues.amount
              }
              currency={
                paymentStatus === 'SUCCESS' && currentTransaction
                  ? currentTransaction.currency
                  : previewValues.currency
              }
            />
          </div>
        </div>
      </motion.section>

      {/* Recent Transactions Section */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.12 }}
      >
        <TransactionHistory />
      </motion.div>
    </div>
  );
}
