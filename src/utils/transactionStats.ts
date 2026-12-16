import type {
  CurrencyCode,
  DashboardStatistics,
  TransactionRecord,
} from '@/types/payment';

/**
 * Computes dashboard totals from persisted transaction history.
 * Never mixes INR and USD totals and excludes FAILED / TIMEOUT from successful volume.
 */
export function calculateDashboardStats(
  transactions: TransactionRecord[]
): DashboardStatistics {
  let successfulTransactions = 0;
  let failedTransactions = 0;
  let timedOutTransactions = 0;
  const successfulVolumeByCurrency: Record<CurrencyCode, number> = {
    INR: 0,
    USD: 0,
  };

  for (const tx of transactions) {
    if (tx.status === 'SUCCESS') {
      successfulTransactions += 1;
      successfulVolumeByCurrency[tx.currency] += tx.amount;
    } else if (tx.status === 'FAILED') {
      failedTransactions += 1;
    } else if (tx.status === 'TIMEOUT') {
      timedOutTransactions += 1;
    }
  }

  successfulVolumeByCurrency.INR =
    Math.round(successfulVolumeByCurrency.INR * 100) / 100;
  successfulVolumeByCurrency.USD =
    Math.round(successfulVolumeByCurrency.USD * 100) / 100;

  return {
    totalTransactions: transactions.length,
    successfulTransactions,
    failedTransactions,
    timedOutTransactions,
    successfulVolumeByCurrency,
  };
}
