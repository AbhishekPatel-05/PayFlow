import type { CardNetwork } from '@/types/payment';
import { detectCardNetwork, getCardNetworkSpec, stripCardDigits } from '@/utils/cardDetection';

export interface MaskedPreviewChar {
  char: string;
  kind: 'placeholder' | 'masked' | 'digit';
}

/**
 * Formats card digits with a single space every four digits.
 * Caps length according to detected network (15 for Amex, 16 otherwise).
 */
export function formatCardNumber(value: string): string {
  const digits = stripCardDigits(value);
  const network = detectCardNetwork(digits);
  const { maxLength } = getCardNetworkSpec(network);
  const capped = digits.slice(0, maxLength);

  return capped.replace(/(\d{4})(?=\d)/g, '$1 ');
}

/**
 * Produces strictly masked display groups for the live card preview.
 * Only the final 4 digits are revealed once reached; earlier digits stay masked.
 */
export function formatMaskedPreviewGroups(
  cardNumber: string,
  network: CardNetwork
): MaskedPreviewChar[][] {
  const digits = stripCardDigits(cardNumber);
  const { maxLength } = getCardNetworkSpec(network);
  const capped = digits.slice(0, maxLength);
  const revealStart = maxLength - 4;

  const chars: MaskedPreviewChar[] = [];
  for (let i = 0; i < maxLength; i += 1) {
    const ch = capped[i];
    if (!ch) {
      chars.push({ char: '•', kind: 'placeholder' });
    } else if (i >= revealStart) {
      chars.push({ char: ch, kind: 'digit' });
    } else {
      chars.push({ char: '•', kind: 'masked' });
    }
  }

  const groups: MaskedPreviewChar[][] = [];
  for (let i = 0; i < chars.length; i += 4) {
    groups.push(chars.slice(i, i + 4));
  }
  return groups;
}

/**
 * Legacy string helper kept compatible for unit checks and text formatting.
 */
export function formatCardPreviewGroups(
  cardNumber: string,
  network: CardNetwork,
  maskAllExceptLast4 = true
): string[] {
  const digits = stripCardDigits(cardNumber);
  const { maxLength } = getCardNetworkSpec(network);
  const capped = digits.slice(0, maxLength);
  const revealStart = maxLength - 4;

  const chars: string[] = [];
  for (let i = 0; i < maxLength; i += 1) {
    const ch = capped[i];
    if (!ch) {
      chars.push('•');
    } else if (maskAllExceptLast4 && i < revealStart) {
      chars.push('•');
    } else {
      chars.push(ch);
    }
  }

  const groups: string[] = [];
  for (let i = 0; i < chars.length; i += 4) {
    groups.push(chars.slice(i, i + 4).join(''));
  }
  return groups;
}

/**
 * Formats expiry input as MM/YY while preserving smooth backspace behavior.
 */
export function formatExpiryInput(value: string, previousValue = ''): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length === 0) {
    return '';
  }

  if (
    digits.length === 2 &&
    previousValue.length === 3 &&
    previousValue.endsWith('/') &&
    value.length === 2
  ) {
    return digits;
  }

  if (digits.length >= 2) {
    const month = digits.slice(0, 2);
    const year = digits.slice(2);
    return year ? `${month}/${year}` : `${month}/`;
  }

  return digits;
}

export function extractLast4(cardNumber: string): string {
  const digits = stripCardDigits(cardNumber);
  return digits.slice(-4);
}
