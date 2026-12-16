import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally avoid logging raw runtime details or sensitive component props
  }

  private handleRecover = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-lg rounded-2xl border border-[#E8E8F4] bg-white p-6 text-center shadow-[0_12px_34px_-18px_rgba(23,33,61,0.14)] sm:p-8"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EF4444]/10 text-[#EF4444]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#17213D]">
            Something went wrong
          </h2>
          <p className="mt-1.5 text-sm text-[#566176]">
            An unexpected interface issue occurred. Your saved transaction history
            remains safe in browser storage.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button
              type="button"
              onClick={this.handleRecover}
              className="payflow-gradient-btn rounded-xl text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restore Dashboard</span>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
