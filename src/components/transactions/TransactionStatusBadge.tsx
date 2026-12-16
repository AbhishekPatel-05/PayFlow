import { CheckCircle2, ClockAlert, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { TransactionStatus } from '@/types/payment';

interface TransactionStatusBadgeProps {
  status: TransactionStatus;
}

export function TransactionStatusBadge({ status }: TransactionStatusBadgeProps) {
  switch (status) {
    case 'SUCCESS':
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          <span>Success</span>
        </Badge>
      );
    case 'FAILED':
      return (
        <Badge variant="danger">
          <XCircle className="h-3 w-3" />
          <span>Failed</span>
        </Badge>
      );
    case 'TIMEOUT':
      return (
        <Badge variant="warning">
          <ClockAlert className="h-3 w-3" />
          <span>Timeout</span>
        </Badge>
      );
  }
}
