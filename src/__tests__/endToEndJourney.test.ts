import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLIENT_TIMEOUT_MS,
  isAbortError,
  processGatewayPayment,
} from '@/services/mockGateway';
import {
  loadStoredTransactions,
  resetStorageWriteCacheForTests,
  TRANSACTION_STORAGE_KEY,
  type StorageLike,
} from '@/services/transactionStorage';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import { detectCardNetwork } from '@/utils/cardDetection';
import { formatCardNumber, formatExpiryInput } from '@/utils/cardFormatting';
import { paymentFormSchema } from '@/utils/paymentSchema';
import { calculateDashboardStats } from '@/utils/transactionStats';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

describe('Phase 7 End-to-End Payment Gateway Journey', () => {
  let memoryStorage: StorageLike;

  beforeEach(() => {
    vi.useFakeTimers();
    resetStorageWriteCacheForTests();
    memoryStorage = createMemoryStorage();

    (
      globalThis as unknown as {
        window?: {
          localStorage: StorageLike;
          addEventListener: () => void;
          removeEventListener: () => void;
        };
      }
    ).window = {
      localStorage: memoryStorage,
      addEventListener: () => {},
      removeEventListener: () => {},
    };

    usePayFlowStore.setState({
      activeSection: 'overview',
      isMobileMenuOpen: false,
      transactions: [],
      hasLoadedTransactions: true,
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
    vi.useRealTimers();
    delete (globalThis as unknown as { window?: unknown }).window;
    resetStorageWriteCacheForTests();
  });

  it('completes full journey: validation -> timeout -> retry -> success -> reload persistence -> stats -> clear', async () => {
    // 1. Validate & format Visa input
    const formattedCard = formatCardNumber('4242424242424242');
    const formattedExpiry = formatExpiryInput('0829', '082');
    expect(formattedCard).toBe('4242 4242 4242 4242');
    expect(formattedExpiry).toBe('08/29');
    expect(detectCardNetwork(formattedCard)).toBe('visa');

    const parsedForm = paymentFormSchema.safeParse({
      cardholderName: 'Alex Rivera',
      cardNumber: formattedCard,
      expiryDate: formattedExpiry,
      cvv: '873',
      amount: '2499.00',
      currency: 'INR',
    });
    expect(parsedForm.success).toBe(true);

    // 2. Attempt 1 hits 6s client AbortController timeout against 8s gateway delay
    const attempt1 = usePayFlowStore.getState().startPayment({
      amount: 2499,
      currency: 'INR',
      cardholderName: 'Alex Rivera',
      cardNetwork: 'visa',
      cardLast4: '4242',
    });
    expect(attempt1).not.toBeNull();
    const originalTxnId = attempt1!.request.transactionId;

    const controller1 = new AbortController();
    const timer1 = setTimeout(() => controller1.abort(), CLIENT_TIMEOUT_MS);
    const pending1 = processGatewayPayment(attempt1!.request, {
      forcedOutcome: 'TIMEOUT',
      signal: controller1.signal,
    }).catch((err: unknown) => err);

    await vi.advanceTimersByTimeAsync(CLIENT_TIMEOUT_MS);
    const err1 = await pending1;
    clearTimeout(timer1);
    expect(isAbortError(err1)).toBe(true);

    usePayFlowStore.getState().setPaymentTimeout(originalTxnId, attempt1!.requestSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('TIMEOUT');
    expect(usePayFlowStore.getState().transactions).toHaveLength(1);

    // 3. Attempt 2 retries with SAME TXN ID and succeeds after ~2s
    const attempt2 = usePayFlowStore.getState().retryPayment();
    expect(attempt2!.request.transactionId).toBe(originalTxnId);
    expect(attempt2!.request.attempt).toBe(2);

    const pending2 = processGatewayPayment(attempt2!.request, {
      forcedOutcome: 'SUCCESS',
    });
    await vi.advanceTimersByTimeAsync(2000);
    const response2 = await pending2;

    usePayFlowStore.getState().setPaymentSuccess(response2, attempt2!.requestSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('SUCCESS');

    // Still 1 record in history (updated in place)
    expect(usePayFlowStore.getState().transactions).toHaveLength(1);
    expect(usePayFlowStore.getState().transactions[0]?.attempts).toBe(2);
    expect(usePayFlowStore.getState().transactions[0]?.status).toBe('SUCCESS');

    // 4. Reset and run a failed Amex USD transaction across all 3 attempts
    usePayFlowStore.getState().resetPayment({ resetForm: true });
    const amexCard = formatCardNumber('378282246310005');
    expect(detectCardNetwork(amexCard)).toBe('amex');

    const fail1 = usePayFlowStore.getState().startPayment({
      amount: 149.5,
      currency: 'USD',
      cardholderName: 'Rohan Kulkarni',
      cardNetwork: 'amex',
      cardLast4: '0005',
    });
    const failedTxnId = fail1!.request.transactionId;
    expect(failedTxnId).not.toBe(originalTxnId);

    const failRes1 = processGatewayPayment(fail1!.request, { forcedOutcome: 'FAILED' });
    await vi.advanceTimersByTimeAsync(2000);
    const r1 = await failRes1;
    usePayFlowStore.getState().setPaymentFailure(failedTxnId, r1.failureReason!, fail1!.requestSeq);

    const fail2 = usePayFlowStore.getState().retryPayment();
    usePayFlowStore.getState().setPaymentFailure(failedTxnId, 'Declined', fail2!.requestSeq);
    const fail3 = usePayFlowStore.getState().retryPayment();
    usePayFlowStore.getState().setPaymentFailure(failedTxnId, 'Declined', fail3!.requestSeq);
    expect(usePayFlowStore.getState().retryPayment()).toBeNull();

    // 5. Simulate page refresh & verify sanitized persistence and separate INR/USD stats
    const rawStorageString = memoryStorage.getItem(TRANSACTION_STORAGE_KEY);
    expect(rawStorageString).toBeTruthy();
    expect(rawStorageString).not.toContain('424242424242');
    expect(rawStorageString).not.toContain('378282246310005');
    expect(rawStorageString).not.toContain('873');
    expect(rawStorageString).not.toContain('cvv');

    usePayFlowStore.setState({ transactions: [], hasLoadedTransactions: false });
    const loaded = loadStoredTransactions(memoryStorage);
    expect(loaded.transactions).toHaveLength(2);

    const stats = calculateDashboardStats(loaded.transactions);
    expect(stats.totalTransactions).toBe(2);
    expect(stats.successfulTransactions).toBe(1);
    expect(stats.failedTransactions).toBe(1);
    expect(stats.successfulVolumeByCurrency.INR).toBe(2499);
    expect(stats.successfulVolumeByCurrency.USD).toBe(0);

    // 6. Confirm history clearing removes store & localStorage cleanly
    usePayFlowStore.getState().loadTransactions();
    usePayFlowStore.getState().resetPayment();
    expect(usePayFlowStore.getState().clearTransactionHistory()).toBe(true);
    expect(usePayFlowStore.getState().transactions).toHaveLength(0);
    expect(memoryStorage.getItem(TRANSACTION_STORAGE_KEY)).toBeNull();
  });
});
