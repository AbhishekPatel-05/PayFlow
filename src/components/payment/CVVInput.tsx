import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CardNetwork } from '@/types/payment';
import { getCardNetworkSpec, stripCardDigits } from '@/utils/cardDetection';

interface CVVInputProps {
  value: string;
  network: CardNetwork;
  error?: string;
  showError: boolean;
  isValid: boolean;
  disabled?: boolean;
  onChange: (digitsValue: string) => void;
  onBlur: () => void;
}

export function CVVInput({
  value,
  network,
  error,
  showError,
  isValid,
  disabled = false,
  onChange,
  onBlur,
}: CVVInputProps) {
  const [revealed, setRevealed] = useState(false);
  const { cvvLength } = getCardNetworkSpec(network);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Label htmlFor="card-cvv">CVV</Label>
          {isValid && !showError ? (
            <CheckCircle2
              aria-label="Valid CVV"
              className="h-3.5 w-3.5 text-[#10B981]"
            />
          ) : null}
        </div>
        <span className="text-[11px] font-medium text-[#566176]">
          {cvvLength} digits
        </span>
      </div>

      <div className="relative">
        <Input
          id="card-cvv"
          type={revealed ? 'text' : 'password'}
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={cvvLength === 4 ? '••••' : '•••'}
          maxLength={cvvLength}
          value={value}
          disabled={disabled}
          hasError={showError}
          isValid={isValid && !showError}
          aria-describedby={
            showError ? 'card-cvv-hint card-cvv-error' : 'card-cvv-hint'
          }
          className="pr-10 font-mono tracking-widest tabular-nums"
          onChange={(e) =>
            onChange(stripCardDigits(e.target.value).slice(0, cvvLength))
          }
          onBlur={onBlur}
        />
        <button
          type="button"
          onClick={() => setRevealed((prev) => !prev)}
          aria-label={revealed ? 'Hide CVV' : 'Show CVV'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#566176] transition-colors hover:bg-[#F7F7FF] hover:text-[#17213D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
        >
          {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <span id="card-cvv-hint" className="sr-only">
        {cvvLength}-digit card security code.
      </span>

      {showError && error ? (
        <p
          id="card-cvv-error"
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
