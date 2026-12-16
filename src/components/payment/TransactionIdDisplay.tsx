import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/utils/cn';

interface TransactionIdDisplayProps {
  transactionId: string;
  className?: string;
}

export function TransactionIdDisplay({
  transactionId,
  className,
}: TransactionIdDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transactionId);
      setCopied(true);
      toast.success('Transaction ID copied');
      globalThis.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Unable to copy transaction ID');
    }
  };

  return (
    <div
      className={cn(
        'inline-flex max-w-full items-center gap-2 rounded-xl border border-[#E8E8F4] bg-white px-3 py-1.5',
        className
      )}
    >
      <span className="truncate font-mono text-xs font-semibold text-[#17213D]">
        {transactionId}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy transaction ID ${transactionId}`}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#566176] transition-colors hover:bg-[#F7F7FF] hover:text-[#6257F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[#10B981]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}
