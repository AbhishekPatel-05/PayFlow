import type {
  GatewayOutcome,
  GatewayPaymentRequest,
  GatewayPaymentResponse,
} from '@/types/payment';

export const GATEWAY_OUTCOME_PROBABILITIES = {
  success: 0.6,
  failed: 0.25,
  timeout: 0.15,
} as const;

export const NORMAL_GATEWAY_DELAY_MS = 2000;
export const DELAYED_GATEWAY_DELAY_MS = 8000;
export const CLIENT_TIMEOUT_MS = 6000;
export const MAX_PAYMENT_ATTEMPTS = 3;

export interface GatewayProbabilityWeights {
  success: number;
  failed: number;
  timeout: number;
}

export interface MockGatewayOptions {
  signal?: AbortSignal;
  probabilities?: GatewayProbabilityWeights;
  randomValue?: number;
  forcedOutcome?: GatewayOutcome;
  normalDelayMs?: number;
  delayedDelayMs?: number;
}

const FAILURE_REASONS: readonly string[] = [
  'Insufficient funds available on the card.',
  'Issuing bank declined the authorization request.',
  'Card daily spending limit exceeded.',
  'Issuer risk check requires a different payment method.',
];

function createAbortError(): DOMException {
  return new DOMException('The payment gateway request was aborted.', 'AbortError');
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return true;
  }
  return error instanceof Error && error.name === 'AbortError';
}

/**
 * Centralized random outcome generator allowing easy probability tuning.
 */
export function generateGatewayOutcome(
  probabilities: GatewayProbabilityWeights = GATEWAY_OUTCOME_PROBABILITIES,
  randomValue: number = Math.random()
): GatewayOutcome {
  const safeRandom = Number.isFinite(randomValue) ? randomValue : Math.random();
  const clamped = Math.min(Math.max(safeRandom, 0), 0.999999);
  if (clamped < probabilities.success) {
    return 'SUCCESS';
  }
  if (clamped < probabilities.success + probabilities.failed) {
    return 'FAILED';
  }
  return 'TIMEOUT';
}

function generateAuthCode(): string {
  const token = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X');
  return `AUTH-${token}`;
}

/**
 * Simulates an asynchronous payment gateway without calling any real payment SDK.
 * - Normal success/failure resolves after ~2s
 * - Delayed gateway response resolves after 8s (cancelled at 6s by client AbortController)
 */
export function processGatewayPayment(
  request: GatewayPaymentRequest,
  options: MockGatewayOptions = {}
): Promise<GatewayPaymentResponse> {
  const { signal } = options;
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  const outcome =
    options.forcedOutcome ??
    generateGatewayOutcome(options.probabilities, options.randomValue);

  const rawDelay =
    outcome === 'TIMEOUT'
      ? (options.delayedDelayMs ?? DELAYED_GATEWAY_DELAY_MS)
      : (options.normalDelayMs ?? NORMAL_GATEWAY_DELAY_MS);
  const delayMs = Number.isFinite(rawDelay) ? Math.max(0, rawDelay) : NORMAL_GATEWAY_DELAY_MS;

  return new Promise<GatewayPaymentResponse>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', handleAbort);
      }
    };

    const handleAbort = () => {
      if (settled) {
        return;
      }
      settled = true;
      globalThis.clearTimeout(timerId);
      cleanup();
      reject(createAbortError());
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    const timerId = globalThis.setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      cleanup();

      if (signal?.aborted) {
        reject(createAbortError());
        return;
      }

      const timestamp = new Date().toISOString();

      if (outcome === 'FAILED') {
        const index = Math.floor(Math.random() * FAILURE_REASONS.length);
        const failureReason =
          FAILURE_REASONS[index] ?? 'Issuing bank declined the authorization request.';

        resolve({
          transactionId: request.transactionId,
          status: 'FAILED',
          amount: request.amount,
          currency: request.currency,
          timestamp,
          failureReason,
        });
        return;
      }

      if (outcome === 'TIMEOUT') {
        resolve({
          transactionId: request.transactionId,
          status: 'FAILED',
          amount: request.amount,
          currency: request.currency,
          timestamp,
          failureReason: 'Gateway responded after timeout window.',
        });
        return;
      }

      resolve({
        transactionId: request.transactionId,
        status: 'SUCCESS',
        amount: request.amount,
        currency: request.currency,
        timestamp,
        authCode: generateAuthCode(),
      });
    }, delayMs);
  });
}
