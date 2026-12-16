import fs from 'node:fs';
import path from 'node:path';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { CardPreview } from '@/components/payment/CardPreview';
import { PaymentResultView } from '@/components/payment/PaymentResultView';
import { generateGatewayOutcome } from '@/services/mockGateway';
import {
  loadStoredTransactions,
  resetStorageWriteCacheForTests,
  sanitizeTransactionRecord,
  TRANSACTION_SCHEMA_VERSION,
  TRANSACTION_STORAGE_KEY,
  type StorageLike,
} from '@/services/transactionStorage';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { TransactionRecord } from '@/types/payment';
import { calculateDashboardStats } from '@/utils/transactionStats';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('Phase 6 Security Hardening, Edge Cases & UX Polish', () => {
  let memoryStorage: StorageLike;

  beforeEach(() => {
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
    delete (globalThis as unknown as { window?: unknown }).window;
    resetStorageWriteCacheForTests();
  });

  it('strips unexpected sensitive properties during sanitization and caps failureReason length', () => {
    const dirtyRecord = {
      id: 'TXN-SAFE1234',
      cardholderName: '  Alex Rivera  ',
      maskedCardNumber: '4242 4242 4242 4242',
      cardLast4: '4242424242424242',
      cardNetwork: 'visa',
      amount: 199.995,
      currency: 'USD',
      status: 'FAILED',
      timestamp: '2026-12-16T12:00:00.000Z',
      attempts: 2,
      failureReason: 'X'.repeat(350),
      cardNumber: '4242424242424242',
      cvv: '999',
      authCode: 'AUTH-SECRET',
    } as unknown as TransactionRecord;

    const clean = sanitizeTransactionRecord(dirtyRecord);
    const serialized = JSON.stringify(clean);

    expect(clean.cardLast4).toBe('4242');
    expect(clean.maskedCardNumber).toBe('•••• •••• •••• 4242');
    expect(clean.failureReason).toHaveLength(240);
    expect(serialized).not.toContain('cardNumber');
    expect(serialized).not.toContain('cvv');
    expect(serialized).not.toContain('authCode');
    expect(serialized).not.toContain('424242424242');
  });

  it('handles reset during processing safely without letting late gateway settlement update state', () => {
    const started = usePayFlowStore.getState().startPayment({
      amount: 500,
      currency: 'INR',
      cardholderName: 'Alex Rivera',
      cardNetwork: 'visa',
      cardLast4: '4242',
    });

    expect(usePayFlowStore.getState().paymentStatus).toBe('PROCESSING');

    // User resets mid-flight
    usePayFlowStore.getState().resetPayment({ resetForm: true });
    expect(usePayFlowStore.getState().paymentStatus).toBe('IDLE');
    expect(usePayFlowStore.getState().currentTransaction).toBeNull();
    expect(usePayFlowStore.getState().formResetCounter).toBe(1);

    // Late response from aborted transaction cannot alter IDLE state or record a phantom transaction
    usePayFlowStore.getState().setPaymentSuccess(
      {
        transactionId: started!.request.transactionId,
        status: 'SUCCESS',
        amount: 500,
        currency: 'INR',
        timestamp: new Date().toISOString(),
      },
      started!.requestSeq
    );

    expect(usePayFlowStore.getState().paymentStatus).toBe('IDLE');
    expect(usePayFlowStore.getState().transactions).toHaveLength(0);
  });

  it('rejects out-of-range stored records (oversized amounts, attempts > 3, bad timestamps)', () => {
    memoryStorage.setItem(
      TRANSACTION_STORAGE_KEY,
      JSON.stringify({
        version: TRANSACTION_SCHEMA_VERSION,
        transactions: [
          {
            id: 'TXN-OVERFLOW',
            cardholderName: 'Bad Amount',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 99_999_999,
            currency: 'USD',
            status: 'SUCCESS',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 1,
          },
          {
            id: 'TXN-BADATTEMPT',
            cardholderName: 'Bad Attempts',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 100,
            currency: 'USD',
            status: 'FAILED',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 10,
          },
          {
            id: 'TXN-BADDATE',
            cardholderName: 'Bad Date',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 100,
            currency: 'USD',
            status: 'SUCCESS',
            timestamp: 'not-a-date',
            attempts: 1,
          },
          {
            id: 'TXN-VALID1',
            cardholderName: 'Valid User',
            cardLast4: '4444',
            cardNetwork: 'mastercard',
            amount: 120.5,
            currency: 'USD',
            status: 'SUCCESS',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 1,
          },
        ],
      })
    );

    const result = loadStoredTransactions(memoryStorage);
    expect(result.transactions).toHaveLength(1);
    expect(result.transactions[0]?.id).toBe('TXN-VALID1');
  });

  it('maintains floating-point accuracy when aggregating INR and USD volumes', () => {
    const stats = calculateDashboardStats([
      {
        id: 'TXN-FP1',
        cardholderName: 'A',
        maskedCardNumber: '•••• •••• •••• 4242',
        cardLast4: '4242',
        cardNetwork: 'visa',
        amount: 0.1,
        currency: 'USD',
        status: 'SUCCESS',
        timestamp: '2026-12-16T10:00:00.000Z',
        attempts: 1,
      },
      {
        id: 'TXN-FP2',
        cardholderName: 'B',
        maskedCardNumber: '•••• •••• •••• 4242',
        cardLast4: '4242',
        cardNetwork: 'visa',
        amount: 0.2,
        currency: 'USD',
        status: 'SUCCESS',
        timestamp: '2026-12-16T10:01:00.000Z',
        attempts: 1,
      },
    ]);

    expect(stats.successfulVolumeByCurrency.USD).toBe(0.3);
    expect(stats.successfulVolumeByCurrency.INR).toBe(0);
  });

  it('guards generateGatewayOutcome against NaN random inputs', () => {
    const outcome = generateGatewayOutcome(undefined, Number.NaN);
    expect(['SUCCESS', 'FAILED', 'TIMEOUT']).toContain(outcome);
  });

  it('renders CardPreview cleanly from maskedLast4 after SUCCESS clears raw form state', () => {
    const html = renderToStaticMarkup(
      createElement(CardPreview, {
        cardholderName: 'Alex Rivera',
        cardNumber: '',
        expiryDate: '••/••',
        network: 'visa',
        maskedLast4: '4242',
      })
    );
    const textContent = html.replace(/<[^>]+>/g, '');
    expect(textContent).toContain('ALEX RIVERA');
    expect(textContent).toContain('••••••••••••4242');
  });

  it('renders ErrorBoundary cleanly and distinct error states without raw stack traces', () => {
    expect(ErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true });

    const boundaryHtml = renderToStaticMarkup(
      createElement(
        ErrorBoundary,
        null,
        createElement('div', null, 'Healthy dashboard child')
      )
    );
    expect(boundaryHtml).toContain('Healthy dashboard child');

    const fallbackBoundary = new ErrorBoundary({
      children: createElement('div', null, 'Child'),
    });
    fallbackBoundary.state = { hasError: true };
    const fallbackHtml = renderToStaticMarkup(
      fallbackBoundary.render() as ReactElement
    );
    expect(fallbackHtml).toContain('Something went wrong');
    expect(fallbackHtml).toContain('Restore Dashboard');
    expect(fallbackHtml).not.toContain('Error:');
    expect(fallbackHtml).not.toContain('at ');

    usePayFlowStore.getState().startPayment({
      amount: 350,
      currency: 'USD',
      cardholderName: 'Elena Vance',
      cardNetwork: 'mastercard',
      cardLast4: '4444',
    });
    const txId = usePayFlowStore.getState().currentTransaction!.transactionId;
    const seq = usePayFlowStore.getState().activeRequestSequence;
    usePayFlowStore
      .getState()
      .setPaymentFailure(txId, 'Insufficient funds available on the card.', seq);

    const state = usePayFlowStore.getState();
    const failHtml = renderToStaticMarkup(
      createElement(PaymentResultView, {
        paymentStatus: state.paymentStatus,
        currentTransaction: state.currentTransaction,
        attemptCount: state.attemptCount,
        maxAttempts: state.maxAttempts,
        onRetry: async () => {},
        onReset: () => {},
      })
    );

    expect(failHtml).toContain('Payment Failed');
    expect(failHtml).toContain('Insufficient funds available on the card.');
    expect(failHtml).not.toContain('Error:');
    expect(failHtml).not.toContain('at ');
  });

  it('rejects XSS-like IDs, unsupported currencies/statuses, 16-digit last4, and caps oversized strings', () => {
    const oversizedClean = sanitizeTransactionRecord({
      id: 'TXN-LONG9999',
      cardholderName: `${'Alex\u0007 '.repeat(25)}Rivera`,
      maskedCardNumber: '•••• •••• •••• 4242',
      cardLast4: '4242',
      cardNetwork: 'visa',
      amount: 100,
      currency: 'USD',
      status: 'FAILED',
      timestamp: '2026-12-16T12:00:00.000Z',
      attempts: 1,
      failureReason: 'Bad\u0000reason',
    });
    expect(oversizedClean.cardholderName.length).toBeLessThanOrEqual(60);
    expect(oversizedClean.cardholderName).not.toContain('\u0007');
    expect(oversizedClean.failureReason).toBe('Badreason');

    memoryStorage.setItem(
      TRANSACTION_STORAGE_KEY,
      JSON.stringify({
        version: TRANSACTION_SCHEMA_VERSION,
        transactions: [
          {
            id: '<script>alert(1)</script>',
            cardholderName: 'Attacker',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 100,
            currency: 'USD',
            status: 'SUCCESS',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 1,
          },
          {
            id: 'TXN-BADCURR',
            cardholderName: 'Bad Currency',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 100,
            currency: 'EUR',
            status: 'SUCCESS',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 1,
          },
          {
            id: 'TXN-BADSTAT',
            cardholderName: 'Bad Status',
            cardLast4: '4242',
            cardNetwork: 'visa',
            amount: 100,
            currency: 'USD',
            status: 'COMPROMISED',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 1,
          },
          {
            id: 'TXN-FULLPAN',
            cardholderName: 'Pan Leak',
            cardLast4: '4111111111111111',
            cardNetwork: 'visa',
            amount: 100,
            currency: 'USD',
            status: 'SUCCESS',
            timestamp: '2026-12-16T12:00:00.000Z',
            attempts: 1,
          },
        ],
      })
    );

    const result = loadStoredTransactions(memoryStorage);
    expect(result.transactions).toHaveLength(0);
  });

  it('enforces Vercel security headers and clean production Vite config', () => {
    const rootDir = path.resolve(import.meta.dirname, '../..');
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')
    ) as {
      headers?: Array<{ headers: Array<{ key: string; value: string }> }>;
    };
    const headerKeys =
      vercelConfig.headers?.[0]?.headers.map((entry) => entry.key) ?? [];

    expect(headerKeys).toContain('X-Content-Type-Options');
    expect(headerKeys).toContain('Referrer-Policy');
    expect(headerKeys).toContain('X-Frame-Options');
    expect(headerKeys).toContain('Permissions-Policy');
    expect(headerKeys).toContain('Content-Security-Policy');

    const viteConfigText = fs.readFileSync(
      path.join(rootDir, 'vite.config.ts'),
      'utf8'
    );
    expect(viteConfigText).not.toContain('ngrok');
    expect(viteConfigText).not.toContain('allowedHosts');
  });
});
