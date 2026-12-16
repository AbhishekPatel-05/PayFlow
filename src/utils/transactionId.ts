/**
 * Generates a readable, non-sensitive transaction identifier (e.g. TXN-9F4A2C1B).
 * Never encodes card numbers, CVV, or personal payment details.
 */
export function generateTransactionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    const compact = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
    return `TXN-${compact}`;
  }

  const fallback = Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, '0');
  return `TXN-${fallback}`;
}
