import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import {
  CLIENT_TIMEOUT_MS,
  isAbortError,
  processGatewayPayment,
  type MockGatewayOptions,
} from '@/services/mockGateway';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type {
  GatewayPaymentRequest,
  PaymentFormValues,
  SupportedCardNetwork,
} from '@/types/payment';
import { detectCardNetwork } from '@/utils/cardDetection';
import { extractLast4 } from '@/utils/cardFormatting';
import { formatCurrency } from '@/utils/currencyFormatting';

export type GatewayTestOverrides = Omit<MockGatewayOptions, 'signal'> & {
  timeoutMs?: number;
};

export interface UsePaymentLifecycleResult {
  initiatePayment: (values: PaymentFormValues) => Promise<void>;
  retryCurrentPayment: () => Promise<void>;
  resetCurrentPayment: (options?: { resetForm?: boolean }) => void;
}

export function usePaymentLifecycle(
  testOverrides: GatewayTestOverrides = {}
): UsePaymentLifecycleResult {
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightLockRef = useRef(false);
  const unmountedRef = useRef(false);
  const overridesRef = useRef(testOverrides);
  overridesRef.current = testOverrides;

  const abortActiveAttempt = useCallback(() => {
    if (timeoutTimerRef.current !== null) {
      globalThis.clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inFlightLockRef.current = false;
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      abortActiveAttempt();
    };
  }, [abortActiveAttempt]);

  const executeAttempt = useCallback(
    async (request: GatewayPaymentRequest, requestSeq: number) => {
      if (inFlightLockRef.current) {
        return;
      }

      abortActiveAttempt();
      inFlightLockRef.current = true;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      let didTimeout = false;
      const timeoutMs = overridesRef.current.timeoutMs ?? CLIENT_TIMEOUT_MS;

      const localTimerId = globalThis.setTimeout(() => {
        didTimeout = true;
        controller.abort();
      }, timeoutMs);
      timeoutTimerRef.current = localTimerId;

      const releaseAttemptResources = () => {
        globalThis.clearTimeout(localTimerId);
        if (timeoutTimerRef.current === localTimerId) {
          timeoutTimerRef.current = null;
        }
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          inFlightLockRef.current = false;
        }
      };

      const { setPaymentSuccess, setPaymentFailure, setPaymentTimeout } =
        usePayFlowStore.getState();

      try {
        const response = await processGatewayPayment(request, {
          ...overridesRef.current,
          signal: controller.signal,
        });

        releaseAttemptResources();

        if (
          unmountedRef.current ||
          requestSeq !== usePayFlowStore.getState().activeRequestSequence
        ) {
          return;
        }

        if (response.status === 'SUCCESS') {
          setPaymentSuccess(response, requestSeq);
          toast.success('Payment successful', {
            description: `${formatCurrency(response.amount, response.currency)} approved (${response.transactionId}).`,
          });
        } else {
          const reason =
            response.failureReason ?? 'The issuing bank declined this payment.';
          setPaymentFailure(request.transactionId, reason, requestSeq);
          toast.error('Payment failed', {
            description: reason,
          });
        }
      } catch (error: unknown) {
        releaseAttemptResources();

        if (
          unmountedRef.current ||
          requestSeq !== usePayFlowStore.getState().activeRequestSequence
        ) {
          return;
        }

        if (isAbortError(error)) {
          if (didTimeout) {
            setPaymentTimeout(request.transactionId, requestSeq);
            toast.warning('Gateway timed out', {
              description:
                'No response received within 6 seconds. You can safely retry.',
            });
          }
          return;
        }

        const fallbackReason =
          'An unexpected error occurred while contacting the simulated gateway.';
        setPaymentFailure(request.transactionId, fallbackReason, requestSeq);
        toast.error('Payment failed', {
          description: fallbackReason,
        });
      }
    },
    [abortActiveAttempt]
  );

  const initiatePayment = useCallback(
    async (values: PaymentFormValues) => {
      if (inFlightLockRef.current) {
        return;
      }

      const detected = detectCardNetwork(values.cardNumber);
      if (detected === 'unknown') {
        toast.error('Unsupported card network', {
          description: 'Please enter a valid Visa, Mastercard, or American Express card.',
        });
        return;
      }

      const numericAmount = Number.parseFloat(values.amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        toast.error('Invalid payment amount', {
          description: 'Enter a valid amount greater than zero.',
        });
        return;
      }

      const cardNetwork: SupportedCardNetwork = detected;
      const started = usePayFlowStore.getState().startPayment({
        amount: Math.round(numericAmount * 100) / 100,
        currency: values.currency,
        cardholderName: values.cardholderName.trim(),
        cardNetwork,
        cardLast4: extractLast4(values.cardNumber),
      });

      if (!started) {
        return;
      }

      await executeAttempt(started.request, started.requestSeq);
    },
    [executeAttempt]
  );

  const retryCurrentPayment = useCallback(async () => {
    if (inFlightLockRef.current) {
      return;
    }

    const retried = usePayFlowStore.getState().retryPayment();
    if (!retried) {
      toast.warning('Retry unavailable', {
        description: 'This transaction cannot be retried further. Please start a new payment.',
      });
      return;
    }

    await executeAttempt(retried.request, retried.requestSeq);
  }, [executeAttempt]);

  const resetCurrentPayment = useCallback(
    (options?: { resetForm?: boolean }) => {
      abortActiveAttempt();
      usePayFlowStore.getState().resetPayment(options);
    },
    [abortActiveAttempt]
  );

  return {
    initiatePayment,
    retryCurrentPayment,
    resetCurrentPayment,
  };
}
