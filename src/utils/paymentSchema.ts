import { z } from 'zod';
import { detectCardNetwork } from '@/utils/cardDetection';
import {
  validateCardholderName,
  validateCardNumber,
  validateCvv,
  validateMonetaryAmount,
} from '@/utils/cardValidation';
import { validateExpiryDate } from '@/utils/expiryValidation';

export const paymentFormSchema = z
  .object({
    cardholderName: z.string(),
    cardNumber: z.string(),
    expiryDate: z.string(),
    cvv: z.string(),
    amount: z.string(),
    currency: z.enum(['INR', 'USD']),
  })
  .superRefine((values, ctx) => {
    const nameResult = validateCardholderName(values.cardholderName);
    if (!nameResult.valid) {
      ctx.addIssue({
        code: 'custom',
        path: ['cardholderName'],
        message: nameResult.error ?? 'Invalid cardholder name.',
      });
    }

    const cardResult = validateCardNumber(values.cardNumber);
    if (!cardResult.valid) {
      ctx.addIssue({
        code: 'custom',
        path: ['cardNumber'],
        message: cardResult.error ?? 'Invalid card number.',
      });
    }

    const expiryResult = validateExpiryDate(values.expiryDate);
    if (!expiryResult.valid) {
      ctx.addIssue({
        code: 'custom',
        path: ['expiryDate'],
        message: expiryResult.error ?? 'Invalid expiry date.',
      });
    }

    const detectedNetwork = detectCardNetwork(values.cardNumber);
    const cvvResult = validateCvv(values.cvv, detectedNetwork);
    if (!cvvResult.valid) {
      ctx.addIssue({
        code: 'custom',
        path: ['cvv'],
        message: cvvResult.error ?? 'Invalid CVV.',
      });
    }

    const amountResult = validateMonetaryAmount(values.amount, values.currency);
    if (!amountResult.valid) {
      ctx.addIssue({
        code: 'custom',
        path: ['amount'],
        message: amountResult.error ?? 'Invalid amount.',
      });
    }
  });

export type PaymentSchemaValues = z.infer<typeof paymentFormSchema>;
