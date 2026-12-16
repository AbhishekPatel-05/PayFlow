export interface ParsedExpiry {
  month: number;
  fullYear: number;
}

export interface ExpiryValidationResult {
  valid: boolean;
  error?: string;
}

export function parseExpiryDate(expiry: string): ParsedExpiry | null {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match || !match[1] || !match[2]) {
    return null;
  }

  const month = Number.parseInt(match[1], 10);
  const twoDigitYear = Number.parseInt(match[2], 10);
  const fullYear = 2000 + twoDigitYear;

  return { month, fullYear };
}

export function isExpiryExpired(
  month: number,
  fullYear: number,
  referenceDate: Date = new Date()
): boolean {
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;

  if (fullYear < currentYear) {
    return true;
  }
  if (fullYear === currentYear && month < currentMonth) {
    return true;
  }
  return false;
}

export function validateExpiryDate(
  expiry: string,
  referenceDate: Date = new Date()
): ExpiryValidationResult {
  const trimmed = expiry.trim();
  if (!trimmed) {
    return { valid: false, error: 'Expiry date is required.' };
  }

  if (!/^\d{2}\/\d{2}$/.test(trimmed)) {
    return { valid: false, error: 'Enter expiry as MM/YY.' };
  }

  const parsed = parseExpiryDate(trimmed);
  if (!parsed) {
    return { valid: false, error: 'Month must be between 01 and 12.' };
  }

  if (isExpiryExpired(parsed.month, parsed.fullYear, referenceDate)) {
    return { valid: false, error: 'This card has expired.' };
  }

  const maxYear = referenceDate.getFullYear() + 25;
  if (parsed.fullYear > maxYear) {
    return { valid: false, error: 'Enter a realistic expiration year.' };
  }

  return { valid: true };
}
