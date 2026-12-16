import * as React from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  isValid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', hasError = false, isValid = false, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        aria-invalid={hasError || undefined}
        className={cn(
          'flex h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-[#17213D] shadow-2xs transition-colors duration-150 placeholder:text-[#8E96B0] focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:bg-[#F5F6FD] disabled:opacity-60',
          hasError
            ? 'border-[#EF4444] focus-visible:border-[#EF4444] focus-visible:ring-[#EF4444]/20'
            : isValid
              ? 'border-[#10B981]/60 focus-visible:border-[#10B981] focus-visible:ring-[#10B981]/20'
              : 'border-[#E8E8F4] hover:border-[#C9C9E8] focus-visible:border-[#6257F5] focus-visible:ring-[#6257F5]/20',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
