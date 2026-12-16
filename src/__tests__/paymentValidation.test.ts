import { describe, expect, it } from 'vitest';
import { detectCardNetwork } from '@/utils/cardDetection';
import {
  formatCardNumber,
  formatCardPreviewGroups,
  formatExpiryInput,
  formatMaskedPreviewGroups,
} from '@/utils/cardFormatting';
import {
  passesLuhnCheck,
  validateCardholderName,
  validateCardNumber,
  validateCvv,
  validateMonetaryAmount,
} from '@/utils/cardValidation';
import { formatCurrency } from '@/utils/currencyFormatting';
import { validateExpiryDate } from '@/utils/expiryValidation';
import { paymentFormSchema } from '@/utils/paymentSchema';

describe('Card Detection & Formatting', () => {
  it('detects Visa, Mastercard, and American Express patterns accurately', () => {
    expect(detectCardNetwork('4242 4242 4242 4242')).toBe('visa');
    expect(detectCardNetwork('5555 5555 5555 4444')).toBe('mastercard');
    expect(detectCardNetwork('2223 0000 4840 0011')).toBe('mastercard');
    expect(detectCardNetwork('2720 9999 9999 9999')).toBe('mastercard');
    expect(detectCardNetwork('2721 0000 0000 0000')).toBe('unknown');
    expect(detectCardNetwork('3782 8224 6310 005')).toBe('amex');
    expect(detectCardNetwork('3412 3456 7890 123')).toBe('amex');
    expect(detectCardNetwork('6011 1111 1111 1117')).toBe('unknown');
  });

  it('formats card numbers into 4-digit groups and masks preview safely', () => {
    expect(formatCardNumber('4242abc424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('378282246310005')).toBe('3782 8224 6310 005');
    expect(formatCardPreviewGroups('4242424242424242', 'visa', true)).toEqual([
      '••••',
      '••••',
      '••••',
      '4242',
    ]);

    const masked = formatMaskedPreviewGroups('4242567890123456', 'visa');
    expect(masked[0]?.map((c) => c.char).join('')).toBe('••••');
    expect(masked[3]?.map((c) => c.char).join('')).toBe('3456');
  });

  it('formats expiry inputs cleanly with auto-slash and backspace support', () => {
    expect(formatExpiryInput('0829', '082')).toBe('08/29');
    expect(formatExpiryInput('08', '08/')).toBe('08');
  });
});

describe('Phase 3 Centralized Validation Rules', () => {
  it('validates Visa, Mastercard, and Amex via Luhn and rejects invalid card numbers', () => {
    expect(passesLuhnCheck('4242424242424242')).toBe(true);
    expect(passesLuhnCheck('4111111111119')).toBe(true);
    expect(passesLuhnCheck('5555555555554444')).toBe(true);
    expect(passesLuhnCheck('2223000048400011')).toBe(true);
    expect(passesLuhnCheck('378282246310005')).toBe(true);
    expect(passesLuhnCheck('371449635398431')).toBe(true);
    expect(passesLuhnCheck('4242424242424243')).toBe(false);

    expect(validateCardNumber('4242 4242 4242 4242').valid).toBe(true);
    expect(validateCardNumber('5555 5555 5555 4444').valid).toBe(true);
    expect(validateCardNumber('3782 8224 6310 005').valid).toBe(true);
    expect(validateCardNumber('4242 4242 4242 4243').valid).toBe(false);
    expect(validateCardNumber('6011 1111 1111 1117').valid).toBe(false);
    expect(validateCardNumber('4242 4242').valid).toBe(false);
    expect(validateCardNumber('').valid).toBe(false);
  });

  it('validates cardholder names with letters, spaces, hyphens, and apostrophes only', () => {
    expect(validateCardholderName('Alex Rivera').valid).toBe(true);
    expect(validateCardholderName("Jean-Luc O'Connor").valid).toBe(true);
    expect(validateCardholderName('').valid).toBe(false);
    expect(validateCardholderName('   ').valid).toBe(false);
    expect(validateCardholderName('A').valid).toBe(false);
    expect(validateCardholderName('Alex123').valid).toBe(false);
    expect(validateCardholderName('---').valid).toBe(false);
  });

  it('rejects incorrect expiry formats and expired cards while accepting current/future months', () => {
    const refDate = new Date(2026, 11, 16); // Dec 2026
    expect(validateExpiryDate('12/26', refDate).valid).toBe(true);
    expect(validateExpiryDate('01/27', refDate).valid).toBe(true);
    expect(validateExpiryDate('11/26', refDate).valid).toBe(false);
    expect(validateExpiryDate('05/24', refDate).valid).toBe(false);
    expect(validateExpiryDate('13/28', refDate).valid).toBe(false);
    expect(validateExpiryDate('00/28', refDate).valid).toBe(false);
    expect(validateExpiryDate('1228', refDate).valid).toBe(false);
    expect(validateExpiryDate('', refDate).valid).toBe(false);
  });

  it('enforces network-aware CVV lengths (3 digits Visa/MC, 4 digits Amex)', () => {
    expect(validateCvv('424', 'visa').valid).toBe(true);
    expect(validateCvv('4242', 'visa').valid).toBe(false);
    expect(validateCvv('842', 'mastercard').valid).toBe(true);
    expect(validateCvv('8421', 'mastercard').valid).toBe(false);
    expect(validateCvv('7319', 'amex').valid).toBe(true);
    expect(validateCvv('731', 'amex').valid).toBe(false);
    expect(validateCvv('12a', 'visa').valid).toBe(false);
  });

  it('rejects zero, negative, non-numeric, and over-precision amounts and formats INR/USD', () => {
    expect(validateMonetaryAmount('2499.00', 'INR').valid).toBe(true);
    expect(validateMonetaryAmount('149.5', 'USD').valid).toBe(true);
    expect(validateMonetaryAmount('', 'INR').valid).toBe(false);
    expect(validateMonetaryAmount('0', 'INR').valid).toBe(false);
    expect(validateMonetaryAmount('0.00', 'USD').valid).toBe(false);
    expect(validateMonetaryAmount('-50', 'USD').valid).toBe(false);
    expect(validateMonetaryAmount('12.345', 'USD').valid).toBe(false);
    expect(validateMonetaryAmount('abc', 'INR').valid).toBe(false);
    expect(validateMonetaryAmount('1000001', 'USD').valid).toBe(false);

    expect(formatCurrency(149.5, 'USD')).toBe('$149.50');
    expect(formatCurrency(2499, 'INR')).toContain('2,499.00');
  });

  it('validates complete cross-field payment schema for Visa, Mastercard, and Amex', () => {
    expect(
      paymentFormSchema.safeParse({
        cardholderName: "Jean-Luc O'Connor",
        cardNumber: '3782 8224 6310 005',
        expiryDate: '08/29',
        cvv: '7319',
        amount: '8999.00',
        currency: 'INR',
      }).success
    ).toBe(true);

    expect(
      paymentFormSchema.safeParse({
        cardholderName: 'Alex Rivera',
        cardNumber: '3782 8224 6310 005',
        expiryDate: '08/29',
        cvv: '731',
        amount: '8999.00',
        currency: 'USD',
      }).success
    ).toBe(false);
  });
});
