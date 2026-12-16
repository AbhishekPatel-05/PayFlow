import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PaymentSummary } from '@/components/payment/PaymentSummary';
import { TransactionHistoryView } from '@/components/transactions/TransactionHistory';
import { resetStorageWriteCacheForTests, type StorageLike } from '@/services/transactionStorage';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import { detectCardNetwork } from '@/utils/cardDetection';
import { formatCardNumber } from '@/utils/cardFormatting';
import { validateCardholderName, validateCardNumber, validateCvv } from '@/utils/cardValidation';
import { validateExpiryDate } from '@/utils/expiryValidation';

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

describe('QA Regression & Edge-Case Verification', () => {
  beforeEach(() => {
    resetStorageWriteCacheForTests();
    const memoryStorage = createMemoryStorage();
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
    delete (globalThis as unknown as { window?: unknown }).window;
    resetStorageWriteCacheForTests();
  });

  it('prevents invalid amount text like 100abc, 12.345, -50, and 1e5 from showing bogus totals in PaymentSummary', () => {
    for (const invalidAmount of ['100abc', '12.345', '-50', '1e5', '0', '0.00', '.50']) {
      const inrHtml = renderToStaticMarkup(
        createElement(PaymentSummary, { amountInput: invalidAmount, currency: 'INR' })
      );
      expect(inrHtml).toContain('0.00');
      expect(inrHtml).not.toContain('100.00');
      expect(inrHtml).not.toContain('12.35');
    }

    const validUsdHtml = renderToStaticMarkup(
      createElement(PaymentSummary, { amountInput: '2499.50', currency: 'USD' })
    );
    expect(validUsdHtml).toContain('$2,499.50');
  });

  it('validates all QA card fixtures including pasted/spaced Visa, Mastercard, and Amex', () => {
    const pastedVisa = formatCardNumber('4111-1111-1111-1111');
    expect(pastedVisa).toBe('4111 1111 1111 1111');
    expect(detectCardNetwork(pastedVisa)).toBe('visa');
    expect(validateCardNumber(pastedVisa).valid).toBe(true);
    expect(validateCvv('424', 'visa').valid).toBe(true);
    expect(validateCvv('4242', 'visa').valid).toBe(false);

    const mc = formatCardNumber('5555 5555 5555 4444');
    expect(detectCardNetwork(mc)).toBe('mastercard');
    expect(validateCardNumber(mc).valid).toBe(true);
    expect(validateCvv('842', 'mastercard').valid).toBe(true);

    const amex = formatCardNumber('378282246310005');
    expect(amex).toBe('3782 8224 6310 005');
    expect(detectCardNetwork(amex)).toBe('amex');
    expect(validateCardNumber(amex).valid).toBe(true);
    expect(validateCvv('731', 'amex').valid).toBe(false);
    expect(validateCvv('7319', 'amex').valid).toBe(true);
  });

  it('validates expiry boundaries and rejects leading punctuation names', () => {
    const dec2026 = new Date(2026, 11, 16);
    expect(validateExpiryDate('12/26', dec2026).valid).toBe(true);
    expect(validateExpiryDate('11/26', dec2026).valid).toBe(false);
    expect(validateExpiryDate('00/28', dec2026).valid).toBe(false);
    expect(validateExpiryDate('13/28', dec2026).valid).toBe(false);

    expect(validateCardholderName('--').valid).toBe(false);
    expect(validateCardholderName('1Alex').valid).toBe(false);
    expect(validateCardholderName('   ').valid).toBe(false);
    expect(validateCardholderName('Alex Rivera').valid).toBe(true);
  });

  it('renders live status filter counts inside TransactionHistory', () => {
    usePayFlowStore.getState().addTransaction({
      id: 'TXN-COUNT001',
      cardholderName: 'A',
      maskedCardNumber: '•••• •••• •••• 1111',
      cardLast4: '1111',
      cardNetwork: 'visa',
      amount: 100,
      currency: 'INR',
      status: 'SUCCESS',
      timestamp: '2026-12-16T10:00:00.000Z',
      attempts: 1,
    });
    usePayFlowStore.getState().addTransaction({
      id: 'TXN-COUNT002',
      cardholderName: 'B',
      maskedCardNumber: '•••• •••• •••• 4444',
      cardLast4: '4444',
      cardNetwork: 'mastercard',
      amount: 200,
      currency: 'USD',
      status: 'FAILED',
      timestamp: '2026-12-16T10:05:00.000Z',
      attempts: 2,
      failureReason: 'Declined',
    });

    const state = usePayFlowStore.getState();
    const html = renderToStaticMarkup(
      createElement(TransactionHistoryView, {
        transactions: state.transactions,
        paymentStatus: state.paymentStatus,
        storageError: state.storageError,
        selectedTransaction: state.selectedTransaction,
        onDismissStorageError: state.dismissStorageError,
        onSelectTransaction: state.setSelectedTransaction,
        onClearHistory: state.clearTransactionHistory,
        onMakePayment: () => {},
      })
    );
    const textContent = html.replace(/<[^>]+>/g, '');
    expect(textContent).toContain('All (2)');
    expect(textContent).toContain('Success (1)');
    expect(textContent).toContain('Failed (1)');
    expect(textContent).toContain('Timeout (0)');
  });
});
