import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { CardNetworkBadge } from '@/components/payment/CardNetworkBadge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CardNetwork } from '@/types/payment';
import { formatCardNumber } from '@/utils/cardFormatting';

interface CardNumberInputProps {
  value: string;
  network: CardNetwork;
  error?: string;
  showError: boolean;
  isValid: boolean;
  disabled?: boolean;
  onChange: (formattedValue: string) => void;
  onBlur: () => void;
}

export function CardNumberInput({
  value,
  network,
  error,
  showError,
  isValid,
  disabled = false,
  onChange,
  onBlur,
}: CardNumberInputProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Label htmlFor="card-number">Card number</Label>
          {isValid && !showError ? (
            <CheckCircle2
              aria-label="Valid card number"
              className="h-3.5 w-3.5 text-[#10B981]"
            />
          ) : null}
        </div>
        <span className="text-[11px] font-medium text-[#566176]">
          Visa · Mastercard · Amex
        </span>
      </div>

      <div className="relative">
        <Input
          id="card-number"
          type="text"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 5678 9012 3456"
          value={value}
          disabled={disabled}
          hasError={showError}
          isValid={isValid && !showError}
          aria-describedby={
            showError ? 'card-number-hint card-number-error' : 'card-number-hint'
          }
          className="pr-24 font-mono tracking-wider tabular-nums sm:pr-28"
          onChange={(e) => onChange(formatCardNumber(e.target.value))}
          onBlur={onBlur}
        />
        <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
          <CardNetworkBadge network={network} />
        </div>
      </div>

      <span id="card-number-hint" className="sr-only">
        Enter a 13 or 16-digit Visa, 16-digit Mastercard, or 15-digit American Express number.
      </span>

      {showError && error ? (
        <p
          id="card-number-error"
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
