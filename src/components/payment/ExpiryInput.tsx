import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatExpiryInput } from '@/utils/cardFormatting';

interface ExpiryInputProps {
  value: string;
  error?: string;
  showError: boolean;
  isValid: boolean;
  disabled?: boolean;
  onChange: (formattedValue: string) => void;
  onBlur: () => void;
}

export function ExpiryInput({
  value,
  error,
  showError,
  isValid,
  disabled = false,
  onChange,
  onBlur,
}: ExpiryInputProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor="card-expiry">Expiry date</Label>
        {isValid && !showError ? (
          <CheckCircle2
            aria-label="Valid expiry date"
            className="h-3.5 w-3.5 text-[#10B981]"
          />
        ) : null}
      </div>
      <Input
        id="card-expiry"
        type="text"
        inputMode="numeric"
        autoComplete="cc-exp"
        placeholder="MM/YY"
        maxLength={5}
        value={value}
        disabled={disabled}
        hasError={showError}
        isValid={isValid && !showError}
        aria-describedby={showError ? 'card-expiry-error' : undefined}
        className="font-mono tabular-nums"
        onChange={(e) => onChange(formatExpiryInput(e.target.value, value))}
        onBlur={onBlur}
      />
      {showError && error ? (
        <p
          id="card-expiry-error"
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
