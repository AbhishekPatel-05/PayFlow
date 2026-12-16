import type {
  CurrencyCode,
  SupportedCardNetwork,
  TransactionRecord,
  TransactionStatus,
} from '@/types/payment';

export const TRANSACTION_STORAGE_KEY = 'payflow_transactions_v1';
export const TRANSACTION_SCHEMA_VERSION = 1;

interface PersistedTransactionsEnvelope {
  version: number;
  transactions: TransactionRecord[];
}

export interface StorageLoadResult {
  transactions: TransactionRecord[];
  error: string | null;
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

let lastSerializedPayload: string | null = null;

export function formatMaskedCardLabel(
  last4: string,
  network: SupportedCardNetwork
): string {
  const cleanLast4 = last4.replace(/\D/g, '').slice(-4).padStart(4, '•');
  if (network === 'amex') {
    return `•••• •••••• •${cleanLast4}`;
  }
  return `•••• •••• •••• ${cleanLast4}`;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidCurrency(value: unknown): value is CurrencyCode {
  return value === 'INR' || value === 'USD';
}

function isValidNetwork(value: unknown): value is SupportedCardNetwork {
  return value === 'visa' || value === 'mastercard' || value === 'amex';
}

function isValidStatus(value: unknown): value is TransactionStatus {
  return value === 'SUCCESS' || value === 'FAILED' || value === 'TIMEOUT';
}

function isValidTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

const MAX_CARDHOLDER_NAME_LENGTH = 60;
const MAX_FAILURE_REASON_LENGTH = 240;
const SAFE_TRANSACTION_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

function stripControlCharacters(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '');
}

/**
 * Strips any unexpected properties so raw card digits or CVV can never leak into storage.
 */
export function sanitizeTransactionRecord(tx: TransactionRecord): TransactionRecord {
  const safeLast4 = tx.cardLast4.replace(/\D/g, '').slice(-4);
  const safeId = stripControlCharacters(tx.id).trim().slice(0, 64);
  const safeName = stripControlCharacters(tx.cardholderName)
    .trim()
    .slice(0, MAX_CARDHOLDER_NAME_LENGTH);

  const sanitized: TransactionRecord = {
    id: safeId,
    cardholderName: safeName || 'Cardholder',
    maskedCardNumber: formatMaskedCardLabel(safeLast4, tx.cardNetwork),
    cardLast4: safeLast4,
    cardNetwork: tx.cardNetwork,
    amount: Math.round(tx.amount * 100) / 100,
    currency: tx.currency,
    status: tx.status,
    timestamp: tx.timestamp,
    attempts: Math.max(1, Math.min(3, Math.trunc(tx.attempts))),
  };

  if (tx.failureReason && tx.status !== 'SUCCESS') {
    const safeReason = stripControlCharacters(tx.failureReason)
      .trim()
      .slice(0, MAX_FAILURE_REASON_LENGTH);
    if (safeReason) {
      sanitized.failureReason = safeReason;
    }
  }

  return sanitized;
}

/**
 * Deduplicates by transaction ID and orders newest transactions first.
 */
export function deduplicateAndSortTransactions(
  records: TransactionRecord[]
): TransactionRecord[] {
  const byId = new Map<string, TransactionRecord>();

  for (const record of records) {
    byId.set(record.id, sanitizeTransactionRecord(record));
  }

  return Array.from(byId.values())
    .sort((a, b) => {
      const timeDiff = Date.parse(b.timestamp) - Date.parse(a.timestamp);
      return timeDiff;
    })
    .slice(0, MAX_STORED_TRANSACTIONS);
}

const MAX_STORED_AMOUNT = 1_000_000;
const MAX_STORED_TRANSACTIONS = 200;

function parseValidatedRecord(raw: unknown): TransactionRecord | null {
  if (!isObjectRecord(raw)) {
    return null;
  }

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const cardholderName =
    typeof raw.cardholderName === 'string' ? raw.cardholderName.trim() : '';
  const cardLast4 =
    typeof raw.cardLast4 === 'string' ? raw.cardLast4.replace(/\D/g, '') : '';
  const cardNetwork = isValidNetwork(raw.cardNetwork) ? raw.cardNetwork : null;
  const amount =
    typeof raw.amount === 'number' &&
    Number.isFinite(raw.amount) &&
    raw.amount > 0 &&
    raw.amount <= MAX_STORED_AMOUNT
      ? raw.amount
      : null;
  const currency = isValidCurrency(raw.currency) ? raw.currency : null;
  const status = isValidStatus(raw.status) ? raw.status : null;
  const timestamp = isValidTimestamp(raw.timestamp) ? raw.timestamp : null;
  const attempts =
    typeof raw.attempts === 'number' &&
    Number.isInteger(raw.attempts) &&
    raw.attempts >= 1 &&
    raw.attempts <= 3
      ? raw.attempts
      : null;

  if (
    !SAFE_TRANSACTION_ID_REGEX.test(id) ||
    !cardholderName ||
    cardLast4.length !== 4 ||
    !cardNetwork ||
    amount === null ||
    !currency ||
    !status ||
    !timestamp ||
    attempts === null
  ) {
    return null;
  }

  const failureReason =
    typeof raw.failureReason === 'string' && raw.failureReason.trim()
      ? raw.failureReason.trim()
      : undefined;

  return sanitizeTransactionRecord({
    id,
    cardholderName,
    maskedCardNumber: formatMaskedCardLabel(cardLast4, cardNetwork),
    cardLast4,
    cardNetwork,
    amount,
    currency,
    status,
    timestamp,
    attempts,
    failureReason,
  });
}

function resolveBrowserStorage(customStorage?: StorageLike): StorageLike | null {
  if (customStorage) {
    return customStorage;
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadStoredTransactions(
  customStorage?: StorageLike
): StorageLoadResult {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) {
    return { transactions: [], error: null };
  }

  try {
    const rawText = storage.getItem(TRANSACTION_STORAGE_KEY);
    if (!rawText) {
      return { transactions: [], error: null };
    }

    const parsed: unknown = JSON.parse(rawText);
    if (!isObjectRecord(parsed)) {
      return {
        transactions: [],
        error: 'Saved transaction data was malformed and could not be restored.',
      };
    }

    if (parsed.version !== TRANSACTION_SCHEMA_VERSION) {
      return {
        transactions: [],
        error: 'Saved transaction schema version is unsupported.',
      };
    }

    if (!Array.isArray(parsed.transactions)) {
      return {
        transactions: [],
        error: 'Saved transaction list was malformed and ignored.',
      };
    }

    const validRecords: TransactionRecord[] = [];
    for (const item of parsed.transactions) {
      const validated = parseValidatedRecord(item);
      if (validated) {
        validRecords.push(validated);
      }
    }

    const normalized = deduplicateAndSortTransactions(validRecords);
    lastSerializedPayload = JSON.stringify({
      version: TRANSACTION_SCHEMA_VERSION,
      transactions: normalized,
    } satisfies PersistedTransactionsEnvelope);

    return { transactions: normalized, error: null };
  } catch {
    return {
      transactions: [],
      error: 'Saved transaction history was corrupted and safely ignored.',
    };
  }
}

export function saveStoredTransactions(
  transactions: TransactionRecord[],
  customStorage?: StorageLike
): boolean {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) {
    return false;
  }

  const normalized = deduplicateAndSortTransactions(transactions);
  const envelope: PersistedTransactionsEnvelope = {
    version: TRANSACTION_SCHEMA_VERSION,
    transactions: normalized,
  };
  const serialized = JSON.stringify(envelope);

  if (!customStorage && serialized === lastSerializedPayload) {
    return true;
  }

  try {
    storage.setItem(TRANSACTION_STORAGE_KEY, serialized);
    if (!customStorage) {
      lastSerializedPayload = serialized;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearStoredTransactions(customStorage?: StorageLike): boolean {
  const storage = resolveBrowserStorage(customStorage);
  lastSerializedPayload = null;
  if (!storage) {
    return false;
  }

  try {
    storage.removeItem(TRANSACTION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function resetStorageWriteCacheForTests(): void {
  lastSerializedPayload = null;
}
