export type CardNetwork = 'visa' | 'mastercard' | 'amex' | 'unknown';

export type SupportedCardNetwork = Exclude<CardNetwork, 'unknown'>;

export type CurrencyCode = 'INR' | 'USD';

export type NavSectionId = 'overview' | 'payment' | 'transactions';

export type PaymentLifecycleStatus =
  | 'IDLE'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'TIMEOUT';

export type TransactionStatus = 'SUCCESS' | 'FAILED' | 'TIMEOUT';

export type GatewayOutcome = 'SUCCESS' | 'FAILED' | 'TIMEOUT';

export interface PaymentFormValues {
  cardholderName: string;
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  amount: string;
  currency: CurrencyCode;
}

export interface PaymentExecutionInput {
  amount: number;
  currency: CurrencyCode;
  cardholderName: string;
  cardNetwork: SupportedCardNetwork;
  cardLast4: string;
}

export interface GatewayPaymentRequest extends PaymentExecutionInput {
  transactionId: string;
  attempt: number;
}

export interface GatewayPaymentResponse {
  transactionId: string;
  status: 'SUCCESS' | 'FAILED';
  amount: number;
  currency: CurrencyCode;
  timestamp: string;
  failureReason?: string;
  authCode?: string;
}

export interface CurrentTransactionSummary {
  transactionId: string;
  amount: number;
  currency: CurrencyCode;
  cardholderName: string;
  cardNetwork: SupportedCardNetwork;
  cardLast4: string;
  timestamp: string;
  attemptCount: number;
  maxAttempts: number;
  failureReason?: string;
  authCode?: string;
}

/**
 * Sanitized persisted transaction record.
 * Never includes full card numbers, CVV, or sensitive auth credentials.
 */
export interface TransactionRecord {
  id: string;
  cardholderName: string;
  maskedCardNumber: string;
  cardLast4: string;
  cardNetwork: SupportedCardNetwork;
  amount: number;
  currency: CurrencyCode;
  status: TransactionStatus;
  timestamp: string;
  attempts: number;
  failureReason?: string;
}

export interface DashboardStatistics {
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
  timedOutTransactions: number;
  successfulVolumeByCurrency: Record<CurrencyCode, number>;
}
