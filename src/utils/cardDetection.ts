import type { CardNetwork } from '@/types/payment';

export interface CardNetworkSpec {
  network: CardNetwork;
  label: string;
  shortLabel: string;
  cvvLength: 3 | 4;
  validLengths: readonly number[];
  maxLength: number;
  cardGradient: string;
  accentGlow: string;
}

const MASTERCARD_IIN_REGEX = /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d\d|27[01]\d|2720)/;
const AMEX_IIN_REGEX = /^(34|37)/;
const VISA_IIN_REGEX = /^4/;

export function stripCardDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function detectCardNetwork(cardNumber: string): CardNetwork {
  const digits = stripCardDigits(cardNumber);
  if (!digits) {
    return 'unknown';
  }

  if (AMEX_IIN_REGEX.test(digits)) {
    return 'amex';
  }
  if (VISA_IIN_REGEX.test(digits)) {
    return 'visa';
  }
  if (MASTERCARD_IIN_REGEX.test(digits)) {
    return 'mastercard';
  }

  return 'unknown';
}

const NETWORK_SPECS: Record<CardNetwork, CardNetworkSpec> = {
  visa: {
    network: 'visa',
    label: 'Visa',
    shortLabel: 'VISA',
    cvvLength: 3,
    validLengths: [13, 16],
    maxLength: 16,
    cardGradient:
      'from-[#1E2A78] via-[#4338CA] to-[#22D3EE]',
    accentGlow: 'rgba(34, 211, 238, 0.35)',
  },
  mastercard: {
    network: 'mastercard',
    label: 'Mastercard',
    shortLabel: 'MC',
    cvvLength: 3,
    validLengths: [16],
    maxLength: 16,
    cardGradient:
      'from-[#1E1B4B] via-[#6D28D9] to-[#F97316]',
    accentGlow: 'rgba(139, 92, 246, 0.38)',
  },
  amex: {
    network: 'amex',
    label: 'American Express',
    shortLabel: 'AMEX',
    cvvLength: 4,
    validLengths: [15],
    maxLength: 15,
    cardGradient:
      'from-[#0F172A] via-[#0E7490] to-[#22D3EE]',
    accentGlow: 'rgba(34, 211, 238, 0.42)',
  },
  unknown: {
    network: 'unknown',
    label: 'Card',
    shortLabel: 'CARD',
    cvvLength: 3,
    validLengths: [16],
    maxLength: 16,
    cardGradient:
      'from-[#17213D] via-[#4F46E5] to-[#8B5CF6]',
    accentGlow: 'rgba(98, 87, 245, 0.32)',
  },
};

export function getCardNetworkSpec(network: CardNetwork): CardNetworkSpec {
  return NETWORK_SPECS[network];
}
