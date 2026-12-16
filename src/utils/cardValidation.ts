import type { CardNetwork, CurrencyCode } from '@/types/payment';
import { detectCardNetwork, getCardNetworkSpec, stripCardDigits } from '@/utils/cardDetection';

export interface FieldValidationResult {
  valid: boolean;
  error?: string;
}

export interface CardValidationResult extends FieldValidationResult {
  network: CardNetwork;
}

export interface AmountValidationResult extends FieldValidationResult {
  numericValue?: number;
}

const MAX_TRANSACTION_AMOUNT = 1_000_000;
const CARDHOLDER_NAME_REGEX = /^[\p{L}][\p{L}\s'-]*$/u;

export function passesLuhnCheck(cardNumber: string): boolean {
  const digits = stripCardDigits(cardNumber);
  if (digits.length < 13) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    const digitChar = digits[i];
    if (!digitChar) {
      return false;
    }

    let digit = Number.parseInt(digitChar, 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

export function validateCardNumber(cardNumber: string): CardValidationResult {
  const digits = stripCardDigits(cardNumber);
  const network = detectCardNetwork(digits);

  if (!digits) {
    return { valid: false, network, error: 'Card number is required.' };
  }

  if (network === 'unknown') {
    if (digits.length < 4) {
      return {
        valid: false,
        network,
        error: 'Enter a valid Visa, Mastercard, or American Express card number.',
      };
    }
    return {
      valid: false,
      network,
      error: 'Only Visa, Mastercard, and American Express cards are supported.',
    };
  }

  const spec = getCardNetworkSpec(network);
  if (!spec.validLengths.includes(digits.length)) {
    const expected = spec.validLengths.join(' or ');
    return {
      valid: false,
      network,
      error: `${spec.label} numbers must be ${expected} digits.`,
    };
  }

  if (!passesLuhnCheck(digits)) {
    return {
      valid: false,
      network,
      error: 'Card number failed Luhn check. Please verify the digits.',
    };
  }

  return { valid: true, network };
}

export function validateCvv(cvv: string, network: CardNetwork): FieldValidationResult {
  const trimmed = cvv.trim();
  const { cvvLength, label } = getCardNetworkSpec(network);

  if (!trimmed) {
    return { valid: false, error: 'CVV is required.' };
  }

  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: 'CVV must contain only numbers.' };
  }

  if (trimmed.length !== cvvLength) {
    const networkName = network === 'unknown' ? 'Visa and Mastercard' : label;
    return {
      valid: false,
      error: `${networkName} requires a ${cvvLength}-digit CVV.`,
    };
  }

  return { valid: true };
}

export function validateCardholderName(name: string): FieldValidationResult {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Cardholder name is required.' };
  }

  if (!CARDHOLDER_NAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Name can contain letters, spaces, hyphens, and apostrophes only.',
    };
  }

  const letterCount = trimmed.match(/\p{L}/gu)?.length ?? 0;
  if (letterCount < 2) {
    return { valid: false, error: 'Enter at least 2 letters for the cardholder name.' };
  }

  if (trimmed.length > 60) {
    return { valid: false, error: 'Cardholder name must be 60 characters or fewer.' };
  }

  return { valid: true };
}

export function validateMonetaryAmount(
  amountInput: string,
  currency: CurrencyCode
): AmountValidationResult {
  const trimmed = amountInput.trim();

  if (!trimmed) {
    return { valid: false, error: 'Payment amount is required.' };
  }

  if (/^-/.test(trimmed)) {
    return { valid: false, error: 'Amount must be greater than zero.' };
  }

  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Enter a valid numeric amount (e.g. 249.00).',
    };
  }

  if (/\.\d{3,}$/.test(trimmed)) {
    return {
      valid: false,
      error: 'Amount supports at most 2 decimal places.',
    };
  }

  const numericValue = Number.parseFloat(trimmed);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return { valid: false, error: 'Amount must be greater than zero.' };
  }

  if (numericValue > MAX_TRANSACTION_AMOUNT) {
    const formattedMax = currency === 'INR' ? '₹10,00,000' : '$1,000,000';
    return {
      valid: false,
      error: `Single payment limit is ${formattedMax} ${currency}.`,
    };
  }

  return { valid: true, numericValue };
}
