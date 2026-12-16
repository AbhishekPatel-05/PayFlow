import { create } from 'zustand';
import { MAX_PAYMENT_ATTEMPTS } from '@/services/mockGateway';
import {
  clearStoredTransactions,
  deduplicateAndSortTransactions,
  formatMaskedCardLabel,
  loadStoredTransactions,
  sanitizeTransactionRecord,
  saveStoredTransactions,
} from '@/services/transactionStorage';
import type {
  CurrentTransactionSummary,
  GatewayPaymentRequest,
  GatewayPaymentResponse,
  NavSectionId,
  PaymentExecutionInput,
  PaymentLifecycleStatus,
  TransactionRecord,
  TransactionStatus,
} from '@/types/payment';
import { generateTransactionId } from '@/utils/transactionId';

export interface StartedPaymentAttempt {
  request: GatewayPaymentRequest;
  requestSeq: number;
}

export interface PayFlowStoreState {
  activeSection: NavSectionId;
  isMobileMenuOpen: boolean;
  transactions: TransactionRecord[];
  hasLoadedTransactions: boolean;
  storageError: string | null;
  selectedTransaction: TransactionRecord | null;

  paymentStatus: PaymentLifecycleStatus;
  currentTransaction: CurrentTransactionSummary | null;
  attemptCount: number;
  maxAttempts: number;
  activeRequestSequence: number;
  formResetCounter: number;

  setActiveSection: (section: NavSectionId) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setSelectedTransaction: (transaction: TransactionRecord | null) => void;

  loadTransactions: () => void;
  addTransaction: (transaction: TransactionRecord) => void;
  updateTransaction: (
    id: string,
    updates: Partial<Omit<TransactionRecord, 'id'>>
  ) => void;
  clearTransactionHistory: () => boolean;
  dismissStorageError: () => void;

  startPayment: (details: PaymentExecutionInput) => StartedPaymentAttempt | null;
  retryPayment: () => StartedPaymentAttempt | null;
  setPaymentSuccess: (response: GatewayPaymentResponse, requestSeq?: number) => void;
  setPaymentFailure: (
    transactionId: string,
    failureReason: string,
    requestSeq?: number
  ) => void;
  setPaymentTimeout: (transactionId: string, requestSeq?: number) => void;
  resetPayment: (options?: { resetForm?: boolean }) => void;
}

const DEFAULT_TIMEOUT_REASON =
  'The payment gateway did not respond within 6 seconds. Your card was not charged.';

function buildLifecycleTransactionRecord(
  current: CurrentTransactionSummary,
  status: TransactionStatus,
  timestamp: string,
  failureReason?: string
): TransactionRecord {
  return sanitizeTransactionRecord({
    id: current.transactionId,
    cardholderName: current.cardholderName,
    maskedCardNumber: formatMaskedCardLabel(current.cardLast4, current.cardNetwork),
    cardLast4: current.cardLast4,
    cardNetwork: current.cardNetwork,
    amount: current.amount,
    currency: current.currency,
    status,
    timestamp,
    attempts: current.attemptCount,
    failureReason: status === 'SUCCESS' ? undefined : failureReason,
  });
}

function upsertTransactionList(
  existing: TransactionRecord[],
  record: TransactionRecord
): TransactionRecord[] {
  const cleanRecord = sanitizeTransactionRecord(record);
  const withoutExisting = existing.filter((item) => item.id !== cleanRecord.id);
  return deduplicateAndSortTransactions([cleanRecord, ...withoutExisting]);
}

const initialStorageState =
  typeof window !== 'undefined'
    ? loadStoredTransactions()
    : { transactions: [], error: null };

export const usePayFlowStore = create<PayFlowStoreState>((set, get) => ({
  activeSection: 'overview',
  isMobileMenuOpen: false,
  transactions: initialStorageState.transactions,
  hasLoadedTransactions: typeof window !== 'undefined',
  storageError: initialStorageState.error,
  selectedTransaction: null,

  paymentStatus: 'IDLE',
  currentTransaction: null,
  attemptCount: 0,
  maxAttempts: MAX_PAYMENT_ATTEMPTS,
  activeRequestSequence: 0,
  formResetCounter: 0,

  setActiveSection: (activeSection) => set({ activeSection }),
  setMobileMenuOpen: (isMobileMenuOpen) => set({ isMobileMenuOpen }),
  setSelectedTransaction: (selectedTransaction) => set({ selectedTransaction }),

  loadTransactions: () => {
    const loaded = loadStoredTransactions();
    set({
      transactions: loaded.transactions,
      hasLoadedTransactions: true,
      storageError: loaded.error,
    });
  },

  addTransaction: (transaction) => {
    const nextTransactions = upsertTransactionList(get().transactions, transaction);
    saveStoredTransactions(nextTransactions);
    set({ transactions: nextTransactions });
  },

  updateTransaction: (id, updates) => {
    const state = get();
    const existing = state.transactions.find((item) => item.id === id);
    if (!existing) {
      return;
    }

    const updatedRecord = sanitizeTransactionRecord({
      ...existing,
      ...updates,
      id: existing.id,
    });

    const nextTransactions = upsertTransactionList(state.transactions, updatedRecord);
    saveStoredTransactions(nextTransactions);
    set({
      transactions: nextTransactions,
      selectedTransaction:
        state.selectedTransaction?.id === id
          ? updatedRecord
          : state.selectedTransaction,
    });
  },

  clearTransactionHistory: () => {
    const state = get();
    if (state.paymentStatus === 'PROCESSING') {
      return false;
    }

    clearStoredTransactions();
    set({
      transactions: [],
      selectedTransaction: null,
      storageError: null,
    });
    return true;
  },

  dismissStorageError: () => set({ storageError: null }),

  startPayment: (details) => {
    const state = get();
    if (state.paymentStatus === 'PROCESSING') {
      return null;
    }

    const transactionId = generateTransactionId();
    const requestSeq = state.activeRequestSequence + 1;
    const timestamp = new Date().toISOString();

    const summary: CurrentTransactionSummary = {
      transactionId,
      amount: details.amount,
      currency: details.currency,
      cardholderName: details.cardholderName,
      cardNetwork: details.cardNetwork,
      cardLast4: details.cardLast4,
      timestamp,
      attemptCount: 1,
      maxAttempts: MAX_PAYMENT_ATTEMPTS,
    };

    set({
      paymentStatus: 'PROCESSING',
      currentTransaction: summary,
      attemptCount: 1,
      activeRequestSequence: requestSeq,
    });

    return {
      requestSeq,
      request: {
        transactionId,
        attempt: 1,
        ...details,
      },
    };
  },

  retryPayment: () => {
    const state = get();
    const { currentTransaction, paymentStatus, attemptCount } = state;

    if (
      !currentTransaction ||
      (paymentStatus !== 'FAILED' && paymentStatus !== 'TIMEOUT') ||
      attemptCount >= MAX_PAYMENT_ATTEMPTS
    ) {
      return null;
    }

    const nextAttempt = attemptCount + 1;
    const requestSeq = state.activeRequestSequence + 1;
    const timestamp = new Date().toISOString();

    set({
      paymentStatus: 'PROCESSING',
      attemptCount: nextAttempt,
      activeRequestSequence: requestSeq,
      currentTransaction: {
        ...currentTransaction,
        attemptCount: nextAttempt,
        timestamp,
        failureReason: undefined,
      },
    });

    return {
      requestSeq,
      request: {
        transactionId: currentTransaction.transactionId,
        attempt: nextAttempt,
        amount: currentTransaction.amount,
        currency: currentTransaction.currency,
        cardholderName: currentTransaction.cardholderName,
        cardNetwork: currentTransaction.cardNetwork,
        cardLast4: currentTransaction.cardLast4,
      },
    };
  },

  setPaymentSuccess: (response, requestSeq) => {
    const state = get();
    if (
      state.paymentStatus !== 'PROCESSING' ||
      !state.currentTransaction ||
      state.currentTransaction.transactionId !== response.transactionId ||
      (requestSeq !== undefined && requestSeq !== state.activeRequestSequence)
    ) {
      return;
    }

    const updatedSummary: CurrentTransactionSummary = {
      ...state.currentTransaction,
      timestamp: response.timestamp,
      authCode: response.authCode,
      failureReason: undefined,
    };

    const recorded = buildLifecycleTransactionRecord(
      updatedSummary,
      'SUCCESS',
      response.timestamp
    );
    const nextTransactions = upsertTransactionList(state.transactions, recorded);
    saveStoredTransactions(nextTransactions);

    set({
      paymentStatus: 'SUCCESS',
      currentTransaction: updatedSummary,
      transactions: nextTransactions,
    });
  },

  setPaymentFailure: (transactionId, failureReason, requestSeq) => {
    const state = get();
    if (
      state.paymentStatus !== 'PROCESSING' ||
      !state.currentTransaction ||
      state.currentTransaction.transactionId !== transactionId ||
      (requestSeq !== undefined && requestSeq !== state.activeRequestSequence)
    ) {
      return;
    }

    const timestamp = new Date().toISOString();
    const updatedSummary: CurrentTransactionSummary = {
      ...state.currentTransaction,
      timestamp,
      failureReason,
    };

    const recorded = buildLifecycleTransactionRecord(
      updatedSummary,
      'FAILED',
      timestamp,
      failureReason
    );
    const nextTransactions = upsertTransactionList(state.transactions, recorded);
    saveStoredTransactions(nextTransactions);

    set({
      paymentStatus: 'FAILED',
      currentTransaction: updatedSummary,
      transactions: nextTransactions,
    });
  },

  setPaymentTimeout: (transactionId, requestSeq) => {
    const state = get();
    if (
      state.paymentStatus !== 'PROCESSING' ||
      !state.currentTransaction ||
      state.currentTransaction.transactionId !== transactionId ||
      (requestSeq !== undefined && requestSeq !== state.activeRequestSequence)
    ) {
      return;
    }

    const timestamp = new Date().toISOString();
    const updatedSummary: CurrentTransactionSummary = {
      ...state.currentTransaction,
      timestamp,
      failureReason: DEFAULT_TIMEOUT_REASON,
    };

    const recorded = buildLifecycleTransactionRecord(
      updatedSummary,
      'TIMEOUT',
      timestamp,
      DEFAULT_TIMEOUT_REASON
    );
    const nextTransactions = upsertTransactionList(state.transactions, recorded);
    saveStoredTransactions(nextTransactions);

    set({
      paymentStatus: 'TIMEOUT',
      currentTransaction: updatedSummary,
      transactions: nextTransactions,
    });
  },

  resetPayment: (options) => {
    set((state) => ({
      paymentStatus: 'IDLE',
      currentTransaction: null,
      attemptCount: 0,
      activeRequestSequence: state.activeRequestSequence + 1,
      formResetCounter: options?.resetForm
        ? state.formResetCounter + 1
        : state.formResetCounter,
    }));
  },
}));
