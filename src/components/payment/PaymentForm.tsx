import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, CreditCard, Loader2, Lock } from 'lucide-react';
import { AmountInput } from '@/components/payment/AmountInput';
import { CardNumberInput } from '@/components/payment/CardNumberInput';
import { CurrencySelector } from '@/components/payment/CurrencySelector';
import { CVVInput } from '@/components/payment/CVVInput';
import { ExpiryInput } from '@/components/payment/ExpiryInput';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { CurrencyCode, PaymentFormValues } from '@/types/payment';
import { detectCardNetwork, getCardNetworkSpec, stripCardDigits } from '@/utils/cardDetection';
import { paymentFormSchema } from '@/utils/paymentSchema';

interface PaymentFormProps {
  onSubmitPayment: (values: PaymentFormValues) => Promise<void>;
  onPreviewChange: (values: PaymentFormValues) => void;
}

const DEFAULT_VALUES: PaymentFormValues = {
  cardholderName: '',
  cardNumber: '',
  expiryDate: '',
  cvv: '',
  amount: '',
  currency: 'INR',
};

export function PaymentForm({
  onSubmitPayment,
  onPreviewChange,
}: PaymentFormProps) {
  const paymentStatus = usePayFlowStore((s) => s.paymentStatus);
  const formResetCounter = usePayFlowStore((s) => s.formResetCounter);
  const lastHandledResetRef = useRef(formResetCounter);
  const isProcessing = paymentStatus === 'PROCESSING';

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    trigger,
    reset,
    formState: { errors, touchedFields, dirtyFields, submitCount, isValid },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: DEFAULT_VALUES,
  });

  const watched = watch();
  const detectedNetwork = detectCardNetwork(watched.cardNumber);
  const networkSpec = getCardNetworkSpec(detectedNetwork);
  const cardDigits = stripCardDigits(watched.cardNumber);
  const expiryDigits = stripCardDigits(watched.expiryDate);

  useEffect(() => {
    onPreviewChange({ ...watched });
  }, [
    watched.cardholderName,
    watched.cardNumber,
    watched.expiryDate,
    watched.cvv,
    watched.amount,
    watched.currency,
    onPreviewChange,
  ]);

  useEffect(() => {
    if (paymentStatus === 'SUCCESS') {
      reset(DEFAULT_VALUES);
    }
  }, [paymentStatus, reset]);

  useEffect(() => {
    return () => {
      reset(DEFAULT_VALUES);
    };
  }, [reset]);

  useEffect(() => {
    if (formResetCounter !== lastHandledResetRef.current) {
      lastHandledResetRef.current = formResetCounter;
      reset(DEFAULT_VALUES);
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          document.getElementById('cardholder-name')?.focus();
        });
      }
    }
  }, [formResetCounter, reset]);

  const trimmedName = watched.cardholderName.trim();
  const isNameValid = Boolean(
    !errors.cardholderName &&
      (touchedFields.cardholderName || dirtyFields.cardholderName) &&
      trimmedName.length > 0
  );
  const hasInvalidNameChars =
    Boolean(dirtyFields.cardholderName) &&
    trimmedName.length > 0 &&
    Boolean(errors.cardholderName) &&
    (!/^[\p{L}]/u.test(trimmedName) || !/^[\p{L}\s'-]*$/u.test(trimmedName));
  const showNameError = Boolean(
    errors.cardholderName &&
      (touchedFields.cardholderName || submitCount > 0 || hasInvalidNameChars)
  );

  const isCardValid = Boolean(
    !errors.cardNumber &&
      (touchedFields.cardNumber || dirtyFields.cardNumber) &&
      cardDigits.length > 0
  );
  const isCardImmediateErrorReady =
    (cardDigits.length >= 4 && detectedNetwork === 'unknown') ||
    cardDigits.length >= networkSpec.maxLength;
  const showCardError = Boolean(
    errors.cardNumber &&
      (touchedFields.cardNumber || submitCount > 0 || isCardImmediateErrorReady)
  );

  const isExpiryValid = Boolean(
    !errors.expiryDate &&
      (touchedFields.expiryDate || dirtyFields.expiryDate) &&
      watched.expiryDate.length === 5
  );
  const hasInvalidMonthDigits =
    expiryDigits.length >= 2 &&
    (Number.parseInt(expiryDigits.slice(0, 2), 10) < 1 ||
      Number.parseInt(expiryDigits.slice(0, 2), 10) > 12);
  const showExpiryError = Boolean(
    errors.expiryDate &&
      (touchedFields.expiryDate ||
        submitCount > 0 ||
        watched.expiryDate.length === 5 ||
        hasInvalidMonthDigits)
  );

  const isCvvValid = Boolean(
    !errors.cvv &&
      (touchedFields.cvv || dirtyFields.cvv) &&
      watched.cvv.length === networkSpec.cvvLength
  );
  const showCvvError = Boolean(
    errors.cvv &&
      (touchedFields.cvv ||
        submitCount > 0 ||
        watched.cvv.length >= networkSpec.cvvLength)
  );

  const isAmountValid = Boolean(
    !errors.amount &&
      (touchedFields.amount || dirtyFields.amount) &&
      watched.amount.trim().length > 0
  );
  const parsedAmountNum = Number.parseFloat(watched.amount);
  const hasImmediateAmountError =
    Boolean(dirtyFields.amount) &&
    watched.amount.trim().length > 0 &&
    Boolean(errors.amount) &&
    (watched.amount.startsWith('-') ||
      watched.amount.startsWith('.') ||
      /\.\d{3,}$/.test(watched.amount) ||
      !/^\d*(\.\d*)?$/.test(watched.amount) ||
      (Number.isFinite(parsedAmountNum) && parsedAmountNum <= 0));
  const showAmountError = Boolean(
    errors.amount &&
      (touchedFields.amount || submitCount > 0 || hasImmediateAmountError)
  );

  return (
    <Card className="border-[#E8E8F4] bg-white shadow-[0_12px_34px_-18px_rgba(23,33,61,0.14)]">
      <CardHeader className="border-b border-[#F3F3FB] pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2.5 text-xl font-bold text-[#17213D]">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6257F5]/10 text-[#6257F5]">
                <CreditCard className="h-4 w-4" />
              </span>
              <span>New Payment</span>
            </CardTitle>
            <CardDescription className="mt-1.5 text-sm text-[#566176]">
              Enter your payment details to complete a secure transaction.
            </CardDescription>
          </div>
          <span className="hidden rounded-full border border-[#E8E8F4] bg-[#F7F7FF] px-2.5 py-1 text-[11px] font-semibold text-[#6257F5] sm:inline-flex">
            Simulation Gateway
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-5 sm:pt-6">
        <form
          onSubmit={handleSubmit(onSubmitPayment)}
          noValidate
          className="space-y-4 sm:space-y-5"
        >
          {/* 1. Cardholder name — full width */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="cardholder-name">Cardholder name</Label>
              {isNameValid && !showNameError ? (
                <CheckCircle2
                  aria-label="Valid cardholder name"
                  className="h-3.5 w-3.5 text-[#10B981]"
                />
              ) : null}
            </div>
            <Input
              id="cardholder-name"
              type="text"
              autoComplete="cc-name"
              placeholder="Alex Rivera"
              disabled={isProcessing}
              hasError={showNameError}
              isValid={isNameValid && !showNameError}
              aria-describedby={showNameError ? 'cardholder-name-error' : undefined}
              {...register('cardholderName')}
            />
            {showNameError ? (
              <p
                id="cardholder-name-error"
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-[#EF4444]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.cardholderName?.message}</span>
              </p>
            ) : null}
          </div>

          {/* 2. Card number — full width */}
          <Controller
            name="cardNumber"
            control={control}
            render={({ field }) => (
              <CardNumberInput
                value={field.value}
                network={detectedNetwork}
                error={errors.cardNumber?.message}
                showError={showCardError}
                isValid={isCardValid}
                disabled={isProcessing}
                onBlur={field.onBlur}
                onChange={(formatted) => {
                  const nextNetwork = detectCardNetwork(formatted);
                  const nextSpec = getCardNetworkSpec(nextNetwork);
                  field.onChange(formatted);

                  if (watched.cvv) {
                    if (watched.cvv.length > nextSpec.cvvLength) {
                      setValue('cvv', watched.cvv.slice(0, nextSpec.cvvLength), {
                        shouldTouch: true,
                        shouldValidate: true,
                      });
                    } else if (nextNetwork !== detectedNetwork) {
                      setValue('cvv', watched.cvv, {
                        shouldTouch: true,
                        shouldValidate: true,
                      });
                    } else {
                      void trigger('cvv');
                    }
                  }
                }}
              />
            )}
          />

          {/* 3. Expiry and CVV — side by side */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              name="expiryDate"
              control={control}
              render={({ field }) => (
                <ExpiryInput
                  value={field.value}
                  error={errors.expiryDate?.message}
                  showError={showExpiryError}
                  isValid={isExpiryValid}
                  disabled={isProcessing}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />

            <Controller
              name="cvv"
              control={control}
              render={({ field }) => (
                <CVVInput
                  value={field.value}
                  network={detectedNetwork}
                  error={errors.cvv?.message}
                  showError={showCvvError}
                  isValid={isCvvValid}
                  disabled={isProcessing}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          </div>

          {/* 4. Amount and Currency — side by side */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              name="amount"
              control={control}
              render={({ field }) => (
                <AmountInput
                  value={field.value}
                  currency={watched.currency}
                  error={errors.amount?.message}
                  showError={showAmountError}
                  isValid={isAmountValid}
                  disabled={isProcessing}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />

            <Controller
              name="currency"
              control={control}
              render={({ field }) => (
                <CurrencySelector
                  value={field.value}
                  disabled={isProcessing}
                  onChange={(nextCurrency: CurrencyCode) => {
                    field.onChange(nextCurrency);
                    void trigger('amount');
                  }}
                />
              )}
            />
          </div>

          {/* Security reassurance */}
          <div className="flex items-center gap-2.5 rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] px-3.5 py-2.5 text-xs font-medium text-[#566176]">
            <Lock className="h-4 w-4 shrink-0 text-[#6257F5]" />
            <span>Your payment details are handled securely.</span>
          </div>

          {/* Gradient CTA — disabled until valid and immediately locked while processing */}
          <div className="space-y-2 pt-1">
            <motion.div
              whileHover={isValid && !isProcessing ? { y: -1 } : undefined}
              whileTap={isValid && !isProcessing ? { scale: 0.99 } : undefined}
            >
              <Button
                type="submit"
                size="lg"
                disabled={!isValid || isProcessing}
                className="payflow-gradient-btn h-12 w-full rounded-xl text-base font-semibold text-white"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Processing Payment...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    <span>Pay Securely</span>
                  </>
                )}
              </Button>
            </motion.div>
            <p className="text-center text-[11px] text-[#566176]">
              {isValid
                ? 'Protected by a 6-second timeout guard with up to 3 safe retries.'
                : 'Complete all required fields with valid details to enable payment.'}
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
