import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Dialog } from '@/components/ui/dialog';
import { TransactionDetailsBody } from '@/components/transactions/TransactionDetails';
import { TransactionTable } from '@/components/transactions/TransactionTable';
import {
  clearStoredTransactions,
  loadStoredTransactions,
  resetStorageWriteCacheForTests,
  saveStoredTransactions,
  TRANSACTION_SCHEMA_VERSION,
  TRANSACTION_STORAGE_KEY,
  type StorageLike,
} from '@/services/transactionStorage';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { TransactionRecord } from '@/types/payment';
import { calculateDashboardStats } from '@/utils/transactionStats';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function installGlobalWindowStorage(mockStorage: StorageLike) {
  (globalThis as unknown as { window?: { localStorage: StorageLike } }).window = {
    localStorage: mockStorage,
  };
}

function clearGlobalWindow() {
  delete (globalThis as unknown as { window?: unknown }).window;
}

describe('Phase 5 Transaction Persistence, Recording & Statistics', () => {
  let memoryStorage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    resetStorageWriteCacheForTests();
    memoryStorage = createMemoryStorage();
    installGlobalWindowStorage(memoryStorage);

    usePayFlowStore.setState({
      activeSection: 'overview',
      isMobileMenuOpen: false,
      transactions: [],
      hasLoadedTransactions: false,
      storageError: null,
      selectedTransaction: null,
      paymentStatus: 'IDLE',
      currentTransaction: null,
      attemptCount: 0,
      maxAttempts: 3,
      activeRequestSequence: 0,
      formResetCounter: 0,
    });
  });

  afterEach(() => {
    clearGlobalWindow();
    resetStorageWriteCacheForTests();
  });

  it('creates a new transaction and updates existing transactions without duplicates', () => {
    const store = usePayFlowStore.getState();

    const record: TransactionRecord = {
      id: 'TXN-AAA11111',
      cardholderName: 'Alex Rivera',
      maskedCardNumber: '•••• •••• •••• 4242',
      cardLast4: '4242',
      cardNetwork: 'visa',
      amount: 1500,
      currency: 'INR',
      status: 'FAILED',
      timestamp: '2026-12-16T10:00:00.000Z',
      attempts: 1,
      failureReason: 'Insufficient funds.',
    };

    store.addTransaction(record);
    expect(usePayFlowStore.getState().transactions).toHaveLength(1);

    // Adding with same ID updates instead of duplicating
    store.updateTransaction('TXN-AAA11111', {
      status: 'SUCCESS',
      attempts: 2,
      failureReason: undefined,
    });

    const list = usePayFlowStore.getState().transactions;
    expect(list).toHaveLength(1);
    expect(list[0]?.status).toBe('SUCCESS');
    expect(list[0]?.attempts).toBe(2);
    expect(list[0]?.failureReason).toBeUndefined();
  });

  it('records retries on timeout and failure as one single updated history entry', () => {
    const started = usePayFlowStore.getState().startPayment({
      amount: 2499,
      currency: 'INR',
      cardholderName: 'Rohan Kulkarni',
      cardNetwork: 'amex',
      cardLast4: '0005',
    });

    const txnId = started!.request.transactionId;
    usePayFlowStore.getState().setPaymentTimeout(txnId, started!.requestSeq);

    expect(usePayFlowStore.getState().transactions).toHaveLength(1);
    expect(usePayFlowStore.getState().transactions[0]?.status).toBe('TIMEOUT');
    expect(usePayFlowStore.getState().transactions[0]?.attempts).toBe(1);

    // Retry attempt 2 succeeds -> must update same record, no duplicate!
    const retry2 = usePayFlowStore.getState().retryPayment();
    usePayFlowStore.getState().setPaymentSuccess(
      {
        transactionId: txnId,
        status: 'SUCCESS',
        amount: 2499,
        currency: 'INR',
        timestamp: '2026-12-16T11:00:05.000Z',
        authCode: 'AUTH-SECRET99',
      },
      retry2!.requestSeq
    );

    const transactions = usePayFlowStore.getState().transactions;
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.id).toBe(txnId);
    expect(transactions[0]?.status).toBe('SUCCESS');
    expect(transactions[0]?.attempts).toBe(2);
    expect(transactions[0]?.failureReason).toBeUndefined();
  });

  it('persists sanitized metadata and restores history across simulated page reload', () => {
    const started = usePayFlowStore.getState().startPayment({
      amount: 149.5,
      currency: 'USD',
      cardholderName: 'Elena Vance',
      cardNetwork: 'mastercard',
      cardLast4: '4444',
    });

    usePayFlowStore.getState().setPaymentSuccess(
      {
        transactionId: started!.request.transactionId,
        status: 'SUCCESS',
        amount: 149.5,
        currency: 'USD',
        timestamp: '2026-12-16T11:05:00.000Z',
        authCode: 'AUTH-PRIVATE1',
      },
      started!.requestSeq
    );

    const rawPersisted = memoryStorage.getItem(TRANSACTION_STORAGE_KEY);
    expect(rawPersisted).toBeTruthy();

    // Ensure no raw card number, CVV, or authCode is persisted
    expect(rawPersisted).not.toContain('5555');
    expect(rawPersisted).not.toContain('cvv');
    expect(rawPersisted).not.toContain('AUTH-PRIVATE1');

    // Simulate fresh store / reload
    usePayFlowStore.setState({ transactions: [], hasLoadedTransactions: false });
    usePayFlowStore.getState().loadTransactions();

    const restored = usePayFlowStore.getState().transactions;
    expect(restored).toHaveLength(1);
    expect(restored[0]?.id).toBe(started!.request.transactionId);
    expect(restored[0]?.maskedCardNumber).toBe('•••• •••• •••• 4444');
  });

  it('handles corrupted localStorage JSON, wrong schema version, and malformed items safely', () => {
    memoryStorage.setItem(TRANSACTION_STORAGE_KEY, '{corrupted-json');
    const badJsonResult = loadStoredTransactions(memoryStorage);
    expect(badJsonResult.transactions).toEqual([]);
    expect(badJsonResult.error).toBeTruthy();

    memoryStorage.setItem(
      TRANSACTION_STORAGE_KEY,
      JSON.stringify({ version: 99, transactions: [] })
    );
    const badVersionResult = loadStoredTransactions(memoryStorage);
    expect(badVersionResult.transactions).toEqual([]);
    expect(badVersionResult.error).toBeTruthy();

    memoryStorage.setItem(
      TRANSACTION_STORAGE_KEY,
      JSON.stringify({
        version: TRANSACTION_SCHEMA_VERSION,
        transactions: [
          { id: 'BAD-RECORD', amount: -50 },
          {
            id: 'TXN-GOOD1234',
            cardholderName: 'Alex Rivera',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 250,
            currency: 'INR',
            status: 'SUCCESS',
            timestamp: '2026-12-16T11:10:00.000Z',
            attempts: 1,
          },
        ],
      })
    );

    const partialResult = loadStoredTransactions(memoryStorage);
    expect(partialResult.error).toBeNull();
    expect(partialResult.transactions).toHaveLength(1);
    expect(partialResult.transactions[0]?.id).toBe('TXN-GOOD1234');
  });

  it('handles storage write/read exceptions without crashing', () => {
    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect(loadStoredTransactions(throwingStorage).transactions).toEqual([]);
    expect(saveStoredTransactions([], throwingStorage)).toBe(false);
    expect(clearStoredTransactions(throwingStorage)).toBe(false);
  });

  it('calculates dashboard statistics accurately and keeps INR and USD totals strictly separate', () => {
    const sampleTransactions: TransactionRecord[] = [
      {
        id: 'TXN-00000001',
        cardholderName: 'A',
        maskedCardNumber: '•••• •••• •••• 4242',
        cardLast4: '4242',
        cardNetwork: 'visa',
        amount: 2499,
        currency: 'INR',
        status: 'SUCCESS',
        timestamp: '2026-12-16T10:00:00.000Z',
        attempts: 1,
      },
      {
        id: 'TXN-00000002',
        cardholderName: 'B',
        maskedCardNumber: '•••• •••• •••• 4444',
        cardLast4: '4444',
        cardNetwork: 'mastercard',
        amount: 149.5,
        currency: 'USD',
        status: 'SUCCESS',
        timestamp: '2026-12-16T10:05:00.000Z',
        attempts: 1,
      },
      {
        id: 'TXN-00000003',
        cardholderName: 'C',
        maskedCardNumber: '•••• •••••• •0005',
        cardLast4: '0005',
        cardNetwork: 'amex',
        amount: 9999,
        currency: 'INR',
        status: 'FAILED',
        timestamp: '2026-12-16T10:10:00.000Z',
        attempts: 3,
        failureReason: 'Insufficient funds.',
      },
      {
        id: 'TXN-00000004',
        cardholderName: 'D',
        maskedCardNumber: '•••• •••• •••• 4242',
        cardLast4: '4242',
        cardNetwork: 'visa',
        amount: 500,
        currency: 'USD',
        status: 'TIMEOUT',
        timestamp: '2026-12-16T10:15:00.000Z',
        attempts: 2,
        failureReason: 'Timed out.',
      },
    ];

    const stats = calculateDashboardStats(sampleTransactions);
    expect(stats.totalTransactions).toBe(4);
    expect(stats.successfulTransactions).toBe(2);
    expect(stats.failedTransactions).toBe(1);
    expect(stats.timedOutTransactions).toBe(1);
    expect(stats.successfulVolumeByCurrency.INR).toBe(2499);
    expect(stats.successfulVolumeByCurrency.USD).toBe(149.5);
  });

  it('clears history from store and localStorage while never interrupting active payments', () => {
    usePayFlowStore.getState().addTransaction({
      id: 'TXN-CLEAR001',
      cardholderName: 'Alex Rivera',
      maskedCardNumber: '•••• •••• •••• 4242',
      cardLast4: '4242',
      cardNetwork: 'visa',
      amount: 100,
      currency: 'USD',
      status: 'SUCCESS',
      timestamp: '2026-12-16T11:00:00.000Z',
      attempts: 1,
    });

    // Simulate active processing payment -> clear must return false and preserve history
    usePayFlowStore.getState().startPayment({
      amount: 200,
      currency: 'INR',
      cardholderName: 'Alex Rivera',
      cardNetwork: 'visa',
      cardLast4: '4242',
    });
    expect(usePayFlowStore.getState().clearTransactionHistory()).toBe(false);
    expect(usePayFlowStore.getState().transactions).toHaveLength(1);

    // Once payment is idle, clear succeeds and wipes localStorage
    usePayFlowStore.getState().resetPayment();
    expect(usePayFlowStore.getState().clearTransactionHistory()).toBe(true);
    expect(usePayFlowStore.getState().transactions).toHaveLength(0);
    expect(memoryStorage.getItem(TRANSACTION_STORAGE_KEY)).toBeNull();
  });

  it('renders empty state, transaction table rows, and full transaction details safely', () => {
    const emptyHtml = renderToStaticMarkup(
      createElement(TransactionTable, {
        transactions: [],
        hasAnyTransactions: false,
        onSelectTransaction: () => {},
        onMakePayment: () => {},
      })
    );
    expect(emptyHtml).toContain('No transactions yet');
    expect(emptyHtml).toContain('Make a Payment');

    const sampleRecord: TransactionRecord = {
      id: 'TXN-DETAIL99',
      cardholderName: 'Elena Vance',
      maskedCardNumber: '•••• •••• •••• 4444',
      cardLast4: '4444',
      cardNetwork: 'mastercard',
      amount: 149.5,
      currency: 'USD',
      status: 'FAILED',
      timestamp: '2026-12-16T11:20:00.000Z',
      attempts: 2,
      failureReason: 'Card daily spending limit exceeded.',
    };

    const tableHtml = renderToStaticMarkup(
      createElement(TransactionTable, {
        transactions: [sampleRecord],
        hasAnyTransactions: true,
        onSelectTransaction: () => {},
        onMakePayment: () => {},
      })
    );
    expect(tableHtml).toContain('TXN-DETAIL99');
    expect(tableHtml).toContain('Elena Vance');
    expect(tableHtml).toContain('$149.50');
    expect(tableHtml).toContain('View Details');

    const detailsHtml = renderToStaticMarkup(
      createElement(
        Dialog,
        { open: false },
        createElement(TransactionDetailsBody, {
          transaction: sampleRecord,
          copied: false,
          onCopyId: () => {},
          onClose: () => {},
        })
      )
    );
    expect(detailsHtml).toContain('Transaction Details');
    expect(detailsHtml).toContain('TXN-DETAIL99');
    expect(detailsHtml).toContain('Elena Vance');
    expect(detailsHtml).toContain('Mastercard');
    expect(detailsHtml).toContain('•••• •••• •••• 4444');
    expect(detailsHtml).toContain('2 of 3');
    expect(detailsHtml).toContain('Card daily spending limit exceeded.');
  });
});
