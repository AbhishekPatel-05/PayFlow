import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CurrencyCode } from '@/types/payment';

interface CurrencySelectorProps {
  value: CurrencyCode;
  disabled?: boolean;
  onChange: (currency: CurrencyCode) => void;
}

export function CurrencySelector({
  value,
  disabled = false,
  onChange,
}: CurrencySelectorProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="currency-select">Currency</Label>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(nextValue: CurrencyCode) => onChange(nextValue)}
      >
        <SelectTrigger
          id="currency-select"
          aria-label="Currency"
          aria-describedby="currency-select-hint"
        >
          <SelectValue placeholder="Select currency" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="INR">INR (₹)</SelectItem>
          <SelectItem value="USD">USD ($)</SelectItem>
        </SelectContent>
      </Select>
      <span id="currency-select-hint" className="sr-only">
        Choose INR or USD currency for payment summary calculation.
      </span>
    </div>
  );
}
