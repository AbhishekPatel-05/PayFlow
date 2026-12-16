import { useState } from 'react';
import { format } from 'date-fns';
import { ArrowUpRight, Check, Copy, Eye, ReceiptText } from 'lucide-react';
import { toast } from 'sonner';
import { CardNetworkBadge } from '@/components/payment/CardNetworkBadge';
import { TransactionStatusBadge } from '@/components/transactions/TransactionStatusBadge';
import { Button } from '@/components/ui/button';
import type { TransactionRecord } from '@/types/payment';
import { formatCurrency } from '@/utils/currencyFormatting';

interface TransactionTableProps {
  transactions: TransactionRecord[];
  hasAnyTransactions: boolean;
  onSelectTransaction: (transaction: TransactionRecord) => void;
  onMakePayment: () => void;
}

export function TransactionTable({
  transactions,
  hasAnyTransactions,
  onSelectTransaction,
  onMakePayment,
}: TransactionTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      toast.success('Transaction ID copied');
      globalThis.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      toast.error('Unable to copy transaction ID');
    }
  };

  if (!hasAnyTransactions) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E8E8F4] bg-[#F7F7FF] text-[#6257F5] shadow-xs">
          <ReceiptText className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[#17213D]">
          No transactions yet
        </h3>
        <p className="mt-1 max-w-sm text-sm text-[#566176]">
          Your completed payment activity will appear here.
        </p>
        <Button
          type="button"
          onClick={onMakePayment}
          className="payflow-gradient-btn mt-5 rounded-xl px-5 text-sm font-semibold text-white"
        >
          <span>Make a Payment</span>
          <ArrowUpRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-sm font-medium text-[#566176]">
          No transactions match the selected status filter.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Desktop & Tablet Table (md+) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[660px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8E8F4] bg-[#F7F7FF]/70 text-xs font-semibold tracking-wide text-[#566176] uppercase">
              <th className="px-4 py-3.5">Transaction ID</th>
              <th className="px-3.5 py-3.5">Cardholder</th>
              <th className="px-3.5 py-3.5">Payment Method</th>
              <th className="px-3.5 py-3.5">Amount</th>
              <th className="px-3.5 py-3.5">Status</th>
              <th className="px-3.5 py-3.5">Date</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F9]">
            {transactions.map((tx) => {
              const isCopied = copiedId === tx.id;
              return (
                <tr
                  key={tx.id}
                  className="transition-colors hover:bg-[#F7F7FF]/60"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-[#17213D]">
                        {tx.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyId(tx.id)}
                        aria-label={`Copy transaction ID ${tx.id}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#566176] transition-colors hover:bg-[#EEF0FF] hover:text-[#6257F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="px-3.5 py-3.5 font-medium text-[#17213D]">
                    {tx.cardholderName}
                  </td>

                  <td className="px-3.5 py-3.5">
                    <div className="flex items-center gap-2">
                      <CardNetworkBadge network={tx.cardNetwork} />
                      <span className="font-mono text-xs text-[#566176] tabular-nums">
                        •••• {tx.cardLast4}
                      </span>
                    </div>
                  </td>

                  <td className="px-3.5 py-3.5">
                    <div className="font-semibold text-[#17213D] tabular-nums">
                      {formatCurrency(tx.amount, tx.currency)}
                    </div>
                    <div className="text-[11px] font-medium text-[#566176]">
                      {tx.currency}
                    </div>
                  </td>

                  <td className="px-3.5 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      <TransactionStatusBadge status={tx.status} />
                      <span className="text-[11px] text-[#566176] tabular-nums">
                        {tx.attempts} {tx.attempts === 1 ? 'attempt' : 'attempts'}
                      </span>
                    </div>
                  </td>

                  <td className="px-3.5 py-3.5 text-xs text-[#566176] tabular-nums">
                    {format(new Date(tx.timestamp), 'MMM d, yyyy · h:mm a')}
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onSelectTransaction(tx)}
                      aria-label={`View details for transaction ${tx.id}`}
                      className="h-8 gap-1.5 rounded-lg px-3 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View Details</span>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked List (< md) */}
      <ul className="divide-y divide-[#F0F0F9] md:hidden">
        {transactions.map((tx) => {
          const isCopied = copiedId === tx.id;
          return (
            <li key={tx.id} className="space-y-3 px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <TransactionStatusBadge status={tx.status} />
                    <CardNetworkBadge network={tx.cardNetwork} />
                    <span className="font-mono text-xs text-[#566176] tabular-nums">
                      •••• {tx.cardLast4}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#17213D]">
                    {tx.cardholderName}
                  </p>
                  <p className="text-xs text-[#566176] tabular-nums">
                    {format(new Date(tx.timestamp), 'MMM d, yyyy · h:mm a')} ·{' '}
                    {tx.attempts} {tx.attempts === 1 ? 'attempt' : 'attempts'}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-[#17213D] tabular-nums">
                    {formatCurrency(tx.amount, tx.currency)}
                  </p>
                  <p className="text-[11px] font-medium text-[#566176]">
                    {tx.currency}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#F4F4FA] pt-2.5">
                <button
                  type="button"
                  onClick={() => void handleCopyId(tx.id)}
                  aria-label={`Copy transaction ID ${tx.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E8F4] bg-[#F7F7FF] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#17213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
                >
                  <span>{tx.id}</span>
                  {isCopied ? (
                    <Check className="h-3 w-3 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#566176]" />
                  )}
                </button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectTransaction(tx)}
                  aria-label={`View details for transaction ${tx.id}`}
                  className="h-8 gap-1.5 rounded-lg px-3 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View Details</span>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
