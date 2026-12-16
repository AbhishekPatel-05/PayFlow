import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { TransactionDetails } from '@/components/transactions/TransactionDetails';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useSectionNavigation } from '@/hooks/useSectionNavigation';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type {
  PaymentLifecycleStatus,
  TransactionRecord,
  TransactionStatus,
} from '@/types/payment';
import { cn } from '@/utils/cn';

type HistoryFilter = 'ALL' | TransactionStatus;

const FILTER_OPTIONS: ReadonlyArray<{ id: HistoryFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'SUCCESS', label: 'Success' },
  { id: 'FAILED', label: 'Failed' },
  { id: 'TIMEOUT', label: 'Timeout' },
];

interface TransactionHistoryViewProps {
  transactions: TransactionRecord[];
  paymentStatus: PaymentLifecycleStatus;
  storageError: string | null;
  selectedTransaction: TransactionRecord | null;
  onDismissStorageError: () => void;
  onSelectTransaction: (transaction: TransactionRecord | null) => void;
  onClearHistory: () => boolean;
  onMakePayment: () => void;
}

export function TransactionHistoryView({
  transactions,
  paymentStatus,
  storageError,
  selectedTransaction,
  onDismissStorageError,
  onSelectTransaction,
  onClearHistory,
  onMakePayment,
}: TransactionHistoryViewProps) {
  const [activeFilter, setActiveFilter] = useState<HistoryFilter>('ALL');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const statusCounts = useMemo(() => {
    const counts: Record<HistoryFilter, number> = {
      ALL: transactions.length,
      SUCCESS: 0,
      FAILED: 0,
      TIMEOUT: 0,
    };
    for (const tx of transactions) {
      counts[tx.status] += 1;
    }
    return counts;
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (activeFilter === 'ALL') {
      return transactions;
    }
    return transactions.filter((tx) => tx.status === activeFilter);
  }, [transactions, activeFilter]);

  const isProcessing = paymentStatus === 'PROCESSING';
  const canClear = transactions.length > 0 && !isProcessing;

  const handleConfirmClear = () => {
    const cleared = onClearHistory();
    setConfirmClearOpen(false);
    if (cleared) {
      setActiveFilter('ALL');
      toast.success('Transaction history cleared');
    } else {
      toast.warning('Cannot clear history while a payment is processing.');
    }
  };

  return (
    <section
      id="transactions"
      aria-labelledby="recent-transactions-heading"
      className="scroll-mt-24"
    >
      <Card className="border-[#E8E8F4] bg-white shadow-[0_12px_34px_-18px_rgba(23,33,61,0.14)]">
        <CardHeader className="border-b border-[#F3F3FB] pb-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle
                id="recent-transactions-heading"
                className="flex items-center gap-2.5 text-lg font-bold text-[#17213D]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#8B5CF6]/10 text-[#8B5CF6]">
                  <ArrowLeftRight className="h-4 w-4" />
                </span>
                <span>Recent Transactions</span>
                <span className="rounded-full border border-[#E8E8F4] bg-[#F7F7FF] px-2.5 py-0.5 text-xs font-semibold text-[#6257F5] tabular-nums">
                  {transactions.length}
                </span>
              </CardTitle>
              <CardDescription className="mt-1 text-sm text-[#566176]">
                Track your payment activity. Saved locally in browser storage without
                card credentials.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {transactions.length > 0 ? (
                <div
                  role="tablist"
                  aria-label="Filter transactions by status"
                  className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] p-1"
                >
                  {FILTER_OPTIONS.map((option) => {
                    const isSelected = activeFilter === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveFilter(option.id)}
                        className={cn(
                          'rounded-lg px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50',
                          isSelected
                            ? 'bg-white text-[#6257F5] shadow-2xs'
                            : 'text-[#566176] hover:text-[#17213D]'
                        )}
                      >
                        <span>
                          {option.label} ({statusCounts[option.id]})
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {transactions.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canClear}
                  onClick={() => setConfirmClearOpen(true)}
                  className="h-9 gap-1.5 rounded-xl border-[#E8E8F4] text-xs text-[#566176] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/5 hover:text-[#EF4444]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear History</span>
                </Button>
              ) : null}
            </div>
          </div>

          {storageError ? (
            <div
              role="alert"
              className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs font-medium text-[#92400E]"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                <span>{storageError}</span>
              </div>
              <button
                type="button"
                onClick={onDismissStorageError}
                aria-label="Dismiss storage warning"
                className="rounded-md p-1 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="p-0">
          <TransactionTable
            transactions={filteredTransactions}
            hasAnyTransactions={transactions.length > 0}
            onSelectTransaction={onSelectTransaction}
            onMakePayment={onMakePayment}
          />
        </CardContent>
      </Card>

      <TransactionDetails
        transaction={selectedTransaction}
        onClose={() => onSelectTransaction(null)}
      />

      {/* Explicit Confirmation Dialog for Clear History */}
      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EF4444]/10 text-[#EF4444]">
              <Trash2 className="h-5 w-5" />
            </div>
            <DialogTitle className="pt-2">Clear Transaction History?</DialogTitle>
            <DialogDescription>
              This will permanently remove all {transactions.length} saved{' '}
              {transactions.length === 1 ? 'transaction' : 'transactions'} from this
              browser&apos;s localStorage. Any active payment is never interrupted.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmClearOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isProcessing}
              onClick={handleConfirmClear}
            >
              Yes, Clear History
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function TransactionHistory() {
  const transactions = usePayFlowStore((s) => s.transactions);
  const paymentStatus = usePayFlowStore((s) => s.paymentStatus);
  const storageError = usePayFlowStore((s) => s.storageError);
  const dismissStorageError = usePayFlowStore((s) => s.dismissStorageError);
  const selectedTransaction = usePayFlowStore((s) => s.selectedTransaction);
  const setSelectedTransaction = usePayFlowStore((s) => s.setSelectedTransaction);
  const clearTransactionHistory = usePayFlowStore(
    (s) => s.clearTransactionHistory
  );

  const { navigateToSection } = useSectionNavigation();

  return (
    <TransactionHistoryView
      transactions={transactions}
      paymentStatus={paymentStatus}
      storageError={storageError}
      selectedTransaction={selectedTransaction}
      onDismissStorageError={dismissStorageError}
      onSelectTransaction={setSelectedTransaction}
      onClearHistory={clearTransactionHistory}
      onMakePayment={() => navigateToSection('payment')}
    />
  );
}
