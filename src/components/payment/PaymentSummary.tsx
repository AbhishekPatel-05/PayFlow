import { Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CurrencyCode } from '@/types/payment';
import { validateMonetaryAmount } from '@/utils/cardValidation';
import { formatCurrency } from '@/utils/currencyFormatting';

interface PaymentSummaryProps {
  amountInput: string;
  currency: CurrencyCode;
}

export function PaymentSummary({ amountInput, currency }: PaymentSummaryProps) {
  const validation = validateMonetaryAmount(amountInput, currency);
  const paymentAmount =
    validation.valid && validation.numericValue !== undefined
      ? validation.numericValue
      : 0;
  const processingFee = 0;
  const totalAmount = paymentAmount + processingFee;

  return (
    <Card className="border-[#E8E8F4] bg-white shadow-[0_12px_34px_-18px_rgba(23,33,61,0.14)]">
      <CardHeader className="border-b border-[#F3F3FB] pb-3.5">
        <CardTitle className="flex items-center justify-between text-base">
          <span>Payment Summary</span>
          <span className="rounded-full bg-[#6257F5]/10 px-2.5 py-0.5 text-xs font-semibold text-[#6257F5]">
            {currency === 'INR' ? 'INR (₹)' : 'USD ($)'}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <dl className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between text-[#566176]">
            <dt>Payment amount</dt>
            <dd className="font-medium text-[#17213D] tabular-nums">
              {formatCurrency(paymentAmount, currency)}
            </dd>
          </div>

          <div className="flex items-center justify-between text-[#566176]">
            <dt>Selected currency</dt>
            <dd className="font-medium text-[#17213D]">
              {currency === 'INR' ? 'INR (₹)' : 'USD ($)'}
            </dd>
          </div>

          <div className="flex items-center justify-between text-[#566176]">
            <dt>Processing fee</dt>
            <dd className="font-medium text-[#10B981] tabular-nums">
              {formatCurrency(processingFee, currency)}
            </dd>
          </div>

          <div className="flex items-center justify-between border-t border-[#E8E8F4] pt-3">
            <dt className="font-semibold text-[#17213D]">Total amount</dt>
            <dd className="text-lg font-bold tracking-tight text-[#17213D] tabular-nums">
              {formatCurrency(totalAmount, currency)}
            </dd>
          </div>
        </dl>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] px-3.5 py-2.5 text-xs text-[#566176]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6257F5]" />
          <span>
            Simulation environment — no actual money is transferred or settled.
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
