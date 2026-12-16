import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CurrencyCode } from '@/types/payment';
import { validateMonetaryAmount } from '@/utils/cardValidation';
import { getCurrencySymbol } from '@/utils/currencyFormatting';

interface AmountInputProps {
  value: string;
  currency: CurrencyCode;
  error?: string;
  showError: boolean;
  isValid: boolean;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
  onBlur: () => void;
}

export function AmountInput({
  value,
  currency,
  error,
  showError,
  isValid,
  disabled = false,
  onChange,
  onBlur,
}: AmountInputProps) {
  const handleBlur = () => {
    const result = validateMonetaryAmount(value, currency);
    if (result.valid && result.numericValue !== undefined) {
      const normalized = result.numericValue.toFixed(2);
      if (normalized !== value.trim()) {
        onChange(normalized);
      }
    }
    onBlur();
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor="payment-amount">Amount</Label>
        {isValid && !showError ? (
          <CheckCircle2
            aria-label="Valid amount"
            className="h-3.5 w-3.5 text-[#10B981]"
          />
        ) : null}
      </div>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#566176]"
        >
          {getCurrencySymbol(currency)}
        </span>
        <Input
          id="payment-amount"
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          value={value}
          disabled={disabled}
          hasError={showError}
          isValid={isValid && !showError}
          aria-describedby={showError ? 'payment-amount-error' : undefined}
          className="pl-8 font-mono tabular-nums"
          onChange={(e) => onChange(e.target.value.replace(/\s+/g, ''))}
          onBlur={handleBlur}
        />
      </div>
      {showError && error ? (
        <p
          id="payment-amount-error"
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
