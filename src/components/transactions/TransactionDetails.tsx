import { useState } from 'react';
import { format } from 'date-fns';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { CardNetworkBadge } from '@/components/payment/CardNetworkBadge';
import { TransactionStatusBadge } from '@/components/transactions/TransactionStatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { TransactionRecord } from '@/types/payment';
import { getCardNetworkSpec } from '@/utils/cardDetection';
import { formatCurrency } from '@/utils/currencyFormatting';

interface TransactionDetailsProps {
  transaction: TransactionRecord | null;
  onClose: () => void;
}

interface TransactionDetailsBodyProps {
  transaction: TransactionRecord;
  copied: boolean;
  onCopyId: () => void;
  onClose: () => void;
}

export function TransactionDetailsBody({
  transaction,
  copied,
  onCopyId,
  onClose,
}: TransactionDetailsBodyProps) {
  return (
    <div className="space-y-4">
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <TransactionStatusBadge status={transaction.status} />
          <span className="rounded-full bg-[#F7F7FF] px-2.5 py-0.5 text-xs font-semibold text-[#566176] tabular-nums">
            {transaction.attempts}{' '}
            {transaction.attempts === 1 ? 'attempt' : 'attempts'}
          </span>
        </div>
        <DialogTitle className="pt-1">Transaction Details</DialogTitle>
        <DialogDescription>
          Sanitized receipt summary stored in your browser history.
        </DialogDescription>
      </DialogHeader>

      <div className="rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] p-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#566176] uppercase">
              Amount ({transaction.currency})
            </p>
            <p className="mt-1 text-2xl font-bold text-[#17213D] tabular-nums">
              {formatCurrency(transaction.amount, transaction.currency)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <CardNetworkBadge network={transaction.cardNetwork} />
            <span className="font-mono text-xs font-medium text-[#566176] tabular-nums">
              {transaction.maskedCardNumber}
            </span>
          </div>
        </div>
      </div>

      <dl className="divide-y divide-[#F0F0F9] text-sm">
        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-[#566176]">Transaction ID</dt>
          <dd className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-[#17213D]">
              {transaction.id}
            </span>
            <button
              type="button"
              onClick={onCopyId}
              aria-label={`Copy transaction ID ${transaction.id}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E8E8F4] bg-white text-[#566176] transition-colors hover:text-[#6257F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#10B981]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-[#566176]">Cardholder Name</dt>
          <dd className="font-medium text-[#17213D]">
            {transaction.cardholderName}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-[#566176]">Card Network</dt>
          <dd className="font-medium text-[#17213D]">
            {getCardNetworkSpec(transaction.cardNetwork).label}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-[#566176]">Masked Card Number</dt>
          <dd className="font-mono text-xs font-medium text-[#17213D] tabular-nums">
            {transaction.maskedCardNumber}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-[#566176]">Date &amp; Time</dt>
          <dd className="text-xs font-medium text-[#17213D] tabular-nums">
            {format(new Date(transaction.timestamp), 'MMM d, yyyy · hh:mm:ss a')}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="text-[#566176]">Number of Attempts</dt>
          <dd className="font-semibold text-[#17213D] tabular-nums">
            {transaction.attempts} of 3
          </dd>
        </div>

        {transaction.failureReason ? (
          <div className="flex flex-col gap-1.5 py-2.5">
            <dt className="text-[#566176]">Failure Reason</dt>
            <dd className="rounded-xl border border-[#EF4444]/25 bg-[#EF4444]/6 px-3 py-2 text-xs font-medium text-[#B91C1C]">
              {transaction.failureReason}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="flex items-center gap-2 rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] px-3 py-2.5 text-xs text-[#566176]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#6257F5]" />
        <span>
          Raw card numbers and CVV codes are never stored in browser history.
        </span>
      </div>

      <div className="flex justify-end pt-1">
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

export function TransactionDetails({
  transaction,
  onClose,
}: TransactionDetailsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    if (!transaction) {
      return;
    }
    try {
      await navigator.clipboard.writeText(transaction.id);
      setCopied(true);
      toast.success('Transaction ID copied');
      globalThis.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Unable to copy transaction ID');
    }
  };

  return (
    <Dialog
      open={Boolean(transaction)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setCopied(false);
        }
      }}
    >
      <DialogContent>
        {transaction ? (
          <TransactionDetailsBody
            transaction={transaction}
            copied={copied}
            onCopyId={() => void handleCopyId()}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
