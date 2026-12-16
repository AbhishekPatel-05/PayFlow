import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PaymentResultView } from '@/components/payment/PaymentResultView';
import {
  CLIENT_TIMEOUT_MS,
  DELAYED_GATEWAY_DELAY_MS,
  GATEWAY_OUTCOME_PROBABILITIES,
  generateGatewayOutcome,
  isAbortError,
  processGatewayPayment,
} from '@/services/mockGateway';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { PaymentExecutionInput } from '@/types/payment';
import { generateTransactionId } from '@/utils/transactionId';

const SAMPLE_PAYMENT: PaymentExecutionInput = {
  amount: 2499,
  currency: 'INR',
  cardholderName: 'Alex Rivera',
  cardNetwork: 'visa',
  cardLast4: '4242',
};

function resetStoreState() {
  usePayFlowStore.setState({
    activeSection: 'overview',
    isMobileMenuOpen: false,
    transactions: [],
    selectedTransaction: null,
    paymentStatus: 'IDLE',
    currentTransaction: null,
    attemptCount: 0,
    maxAttempts: 3,
    activeRequestSequence: 0,
    formResetCounter: 0,
  });
}

describe('Phase 4 Mock Gateway Service', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('generates readable TXN-XXXXXXXX IDs and centralized 60/25/15 outcomes', () => {
    const id = generateTransactionId();
    expect(id).toMatch(/^TXN-[A-Z0-9]{8}$/);

    expect(generateGatewayOutcome(GATEWAY_OUTCOME_PROBABILITIES, 0.0)).toBe('SUCCESS');
    expect(generateGatewayOutcome(GATEWAY_OUTCOME_PROBABILITIES, 0.59)).toBe('SUCCESS');
    expect(generateGatewayOutcome(GATEWAY_OUTCOME_PROBABILITIES, 0.6)).toBe('FAILED');
    expect(generateGatewayOutcome(GATEWAY_OUTCOME_PROBABILITIES, 0.84)).toBe('FAILED');
    expect(generateGatewayOutcome(GATEWAY_OUTCOME_PROBABILITIES, 0.85)).toBe('TIMEOUT');
    expect(generateGatewayOutcome(GATEWAY_OUTCOME_PROBABILITIES, 0.99)).toBe('TIMEOUT');
  });

  it('returns structured SUCCESS and FAILED responses after simulated ~2s delay', async () => {
    vi.useFakeTimers();

    const successPromise = processGatewayPayment(
      { transactionId: 'TXN-11112222', attempt: 1, ...SAMPLE_PAYMENT },
      { forcedOutcome: 'SUCCESS' }
    );
    await vi.advanceTimersByTimeAsync(2000);
    const successRes = await successPromise;
    expect(successRes.status).toBe('SUCCESS');
    expect(successRes.transactionId).toBe('TXN-11112222');
    expect(successRes.amount).toBe(2499);
    expect(successRes.currency).toBe('INR');
    expect(successRes.authCode).toMatch(/^AUTH-/);

    const failedPromise = processGatewayPayment(
      { transactionId: 'TXN-33334444', attempt: 1, ...SAMPLE_PAYMENT },
      { forcedOutcome: 'FAILED' }
    );
    await vi.advanceTimersByTimeAsync(2000);
    const failedRes = await failedPromise;
    expect(failedRes.status).toBe('FAILED');
    expect(failedRes.failureReason).toBeTruthy();
  });

  it('cancels an 8-second delayed gateway response at the 6-second client AbortController timeout', async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    const pending = processGatewayPayment(
      { transactionId: 'TXN-55556666', attempt: 1, ...SAMPLE_PAYMENT },
      { forcedOutcome: 'TIMEOUT', signal: controller.signal }
    );

    let caughtError: unknown = null;
    const handled = pending.catch((err: unknown) => {
      caughtError = err;
    });

    await vi.advanceTimersByTimeAsync(CLIENT_TIMEOUT_MS - 1);
    expect(controller.signal.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await handled;
    expect(controller.signal.aborted).toBe(true);
    expect(isAbortError(caughtError)).toBe(true);

    // Advancing past the 8-second delayed threshold must remain cleanly cancelled
    await vi.advanceTimersByTimeAsync(DELAYED_GATEWAY_DELAY_MS);
    expect(isAbortError(caughtError)).toBe(true);

    clearTimeout(timeoutId);
  });
});

describe('Phase 4 Zustand Payment Lifecycle, Retry & Race Guards', () => {
  beforeEach(() => {
    resetStoreState();
  });

  it('handles full SUCCESS lifecycle and resets cleanly for a brand-new transaction', () => {
    const store = usePayFlowStore.getState();
    const first = store.startPayment(SAMPLE_PAYMENT);
    expect(first).not.toBeNull();
    expect(usePayFlowStore.getState().paymentStatus).toBe('PROCESSING');
    expect(usePayFlowStore.getState().attemptCount).toBe(1);

    const firstTxnId = first!.request.transactionId;
    expect(firstTxnId).toMatch(/^TXN-[A-Z0-9]{8}$/);

    // Prevent double submission while PROCESSING
    expect(usePayFlowStore.getState().startPayment(SAMPLE_PAYMENT)).toBeNull();

    usePayFlowStore.getState().setPaymentSuccess(
      {
        transactionId: firstTxnId,
        status: 'SUCCESS',
        amount: 2499,
        currency: 'INR',
        timestamp: new Date().toISOString(),
        authCode: 'AUTH-99887',
      },
      first!.requestSeq
    );

    expect(usePayFlowStore.getState().paymentStatus).toBe('SUCCESS');
    expect(usePayFlowStore.getState().currentTransaction?.authCode).toBe('AUTH-99887');

    // Reset after success and verify next transaction generates a new TXN ID
    usePayFlowStore.getState().resetPayment({ resetForm: true });
    expect(usePayFlowStore.getState().paymentStatus).toBe('IDLE');
    expect(usePayFlowStore.getState().formResetCounter).toBe(1);

    const second = usePayFlowStore.getState().startPayment(SAMPLE_PAYMENT);
    expect(second).not.toBeNull();
    expect(second!.request.transactionId).not.toBe(firstTxnId);
  });

  it('reuses the exact same transaction ID across FAILED and TIMEOUT retries up to max 3 attempts', () => {
    const started = usePayFlowStore.getState().startPayment(SAMPLE_PAYMENT);
    expect(started).not.toBeNull();
    const txnId = started!.request.transactionId;

    // Attempt 1 fails
    usePayFlowStore
      .getState()
      .setPaymentFailure(txnId, 'Insufficient funds.', started!.requestSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('FAILED');
    expect(usePayFlowStore.getState().attemptCount).toBe(1);

    // Retry Attempt 2 -> reuses same TXN ID and original details
    const retry2 = usePayFlowStore.getState().retryPayment();
    expect(retry2).not.toBeNull();
    expect(retry2!.request.transactionId).toBe(txnId);
    expect(retry2!.request.attempt).toBe(2);
    expect(retry2!.request.amount).toBe(SAMPLE_PAYMENT.amount);
    expect(retry2!.request.cardLast4).toBe('4242');
    expect(usePayFlowStore.getState().paymentStatus).toBe('PROCESSING');

    // Attempt 2 times out
    usePayFlowStore.getState().setPaymentTimeout(txnId, retry2!.requestSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('TIMEOUT');
    expect(usePayFlowStore.getState().attemptCount).toBe(2);

    // Retry Attempt 3 -> still reuses same TXN ID
    const retry3 = usePayFlowStore.getState().retryPayment();
    expect(retry3).not.toBeNull();
    expect(retry3!.request.transactionId).toBe(txnId);
    expect(retry3!.request.attempt).toBe(3);

    // Attempt 3 fails -> retry limit reached (3/3)
    usePayFlowStore
      .getState()
      .setPaymentFailure(txnId, 'Card declined.', retry3!.requestSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('FAILED');
    expect(usePayFlowStore.getState().attemptCount).toBe(3);

    // 4th attempt is blocked
    expect(usePayFlowStore.getState().retryPayment()).toBeNull();
  });

  it('prevents stale or late responses from modifying a timed-out or newer transaction', () => {
    const first = usePayFlowStore.getState().startPayment(SAMPLE_PAYMENT);
    const firstTxnId = first!.request.transactionId;
    const firstSeq = first!.requestSeq;

    // Timeout occurs first
    usePayFlowStore.getState().setPaymentTimeout(firstTxnId, firstSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('TIMEOUT');

    // Late gateway success arrives for the timed-out attempt -> ignored
    usePayFlowStore.getState().setPaymentSuccess(
      {
        transactionId: firstTxnId,
        status: 'SUCCESS',
        amount: 2499,
        currency: 'INR',
        timestamp: new Date().toISOString(),
      },
      firstSeq
    );
    expect(usePayFlowStore.getState().paymentStatus).toBe('TIMEOUT');

    // User resets and starts a newer transaction
    usePayFlowStore.getState().resetPayment({ resetForm: true });
    const newer = usePayFlowStore.getState().startPayment({
      ...SAMPLE_PAYMENT,
      amount: 999,
    });

    // Stale failure from old requestSeq cannot touch newer transaction
    usePayFlowStore
      .getState()
      .setPaymentFailure(firstTxnId, 'Stale failure', firstSeq);
    expect(usePayFlowStore.getState().paymentStatus).toBe('PROCESSING');
    expect(usePayFlowStore.getState().currentTransaction?.transactionId).toBe(
      newer!.request.transactionId
    );
  });

  it('renders distinct UI views for PROCESSING, SUCCESS, FAILED, TIMEOUT, and exhausted retries', () => {
    const noopRetry = async () => {};
    const noopReset = () => {};

    usePayFlowStore.getState().startPayment(SAMPLE_PAYMENT);
    const txnId = usePayFlowStore.getState().currentTransaction!.transactionId;
    const seq = usePayFlowStore.getState().activeRequestSequence;

    const state1 = usePayFlowStore.getState();
    const processingHtml = renderToStaticMarkup(
      createElement(PaymentResultView, {
        paymentStatus: state1.paymentStatus,
        currentTransaction: state1.currentTransaction,
        attemptCount: state1.attemptCount,
        maxAttempts: state1.maxAttempts,
        onRetry: noopRetry,
        onReset: noopReset,
      })
    );
    expect(processingHtml).toContain('Processing Payment...');
    expect(processingHtml).toContain(txnId);

    usePayFlowStore.getState().setPaymentTimeout(txnId, seq);
    const state2 = usePayFlowStore.getState();
    const timeoutHtml = renderToStaticMarkup(
      createElement(PaymentResultView, {
        paymentStatus: state2.paymentStatus,
        currentTransaction: state2.currentTransaction,
        attemptCount: state2.attemptCount,
        maxAttempts: state2.maxAttempts,
        onRetry: noopRetry,
        onReset: noopReset,
      })
    );
    expect(timeoutHtml).toContain('Gateway Request Timed Out');
    expect(timeoutHtml).toContain('2 retries left');

    const retry2 = usePayFlowStore.getState().retryPayment();
    usePayFlowStore
      .getState()
      .setPaymentFailure(txnId, 'Insufficient funds.', retry2!.requestSeq);
    const retry3 = usePayFlowStore.getState().retryPayment();
    usePayFlowStore
      .getState()
      .setPaymentFailure(txnId, 'Card declined.', retry3!.requestSeq);

    const state3 = usePayFlowStore.getState();
    const exhaustedHtml = renderToStaticMarkup(
      createElement(PaymentResultView, {
        paymentStatus: state3.paymentStatus,
        currentTransaction: state3.currentTransaction,
        attemptCount: state3.attemptCount,
        maxAttempts: state3.maxAttempts,
        onRetry: noopRetry,
        onReset: noopReset,
      })
    );
    expect(exhaustedHtml).toContain('Payment Failed — Max Attempts Reached');
    expect(exhaustedHtml).toContain('Retry Limit Reached (3/3)');
    expect(exhaustedHtml).toContain('Start New Payment');

    // Also verify SUCCESS rendering
    usePayFlowStore.getState().resetPayment({ resetForm: true });
    const okRun = usePayFlowStore.getState().startPayment(SAMPLE_PAYMENT);
    usePayFlowStore.getState().setPaymentSuccess(
      {
        transactionId: okRun!.request.transactionId,
        status: 'SUCCESS',
        amount: 2499,
        currency: 'INR',
        timestamp: new Date().toISOString(),
        authCode: 'AUTH-12345',
      },
      okRun!.requestSeq
    );
    const stateOk = usePayFlowStore.getState();
    const successHtml = renderToStaticMarkup(
      createElement(PaymentResultView, {
        paymentStatus: stateOk.paymentStatus,
        currentTransaction: stateOk.currentTransaction,
        attemptCount: stateOk.attemptCount,
        maxAttempts: stateOk.maxAttempts,
        onRetry: noopRetry,
        onReset: noopReset,
      })
    );
    expect(successHtml).toContain('Payment Successful');
    expect(successHtml).toContain('AUTH-12345');
    expect(successHtml).toContain('Return to Payment Form');
  });
});
