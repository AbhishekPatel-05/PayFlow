import type { CardNetwork } from '@/types/payment';
import { cn } from '@/utils/cn';

interface CardNetworkBadgeProps {
  network: CardNetwork;
  variant?: 'light' | 'onCard';
  className?: string;
}

export function CardNetworkBadge({
  network,
  variant = 'light',
  className,
}: CardNetworkBadgeProps) {
  if (network === 'visa') {
    return (
      <span
        aria-label="Visa"
        className={cn(
          'inline-flex items-center justify-center rounded-md px-2 py-0.5 text-[11px] font-extrabold tracking-wider uppercase select-none',
          variant === 'onCard'
            ? 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs'
            : 'border border-indigo-200 bg-indigo-50 text-[#1E3A8A]',
          className
        )}
      >
        VISA
      </span>
    );
  }

  if (network === 'mastercard') {
    return (
      <span
        aria-label="Mastercard"
        className={cn(
          'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold select-none',
          variant === 'onCard'
            ? 'bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs'
            : 'border border-amber-200/80 bg-amber-50/70 text-[#17213D]',
          className
        )}
      >
        <span className="relative flex h-3.5 w-5 items-center" aria-hidden="true">
          <span className="h-3.5 w-3.5 rounded-full bg-[#EB001B]" />
          <span className="-ml-1.5 h-3.5 w-3.5 rounded-full bg-[#F79E1B]/90" />
        </span>
        <span className="hidden sm:inline tracking-tight">Mastercard</span>
        <span className="sm:hidden tracking-tight">MC</span>
      </span>
    );
  }

  if (network === 'amex') {
    return (
      <span
        aria-label="American Express"
        className={cn(
          'inline-flex items-center justify-center rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase select-none',
          variant === 'onCard'
            ? 'bg-[#22D3EE]/25 text-white ring-1 ring-[#22D3EE]/50 backdrop-blur-xs'
            : 'border border-cyan-200 bg-cyan-50 text-cyan-800',
          className
        )}
      >
        AMEX
      </span>
    );
  }

  return (
    <span
      aria-label="Supported Card Networks"
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase select-none',
        variant === 'onCard'
          ? 'bg-white/10 text-white/80 ring-1 ring-white/20'
          : 'border border-[#E4E7F7] bg-[#F7F7FF] text-[#5B647D]',
        className
      )}
    >
      CARD
    </span>
  );
}
