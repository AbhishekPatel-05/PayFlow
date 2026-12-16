import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#6257F5] to-[#7C5CFC] text-white shadow-[0_10px_24px_-8px_rgba(98,87,245,0.55)] hover:from-[#564AE8] hover:to-[#704EF5] hover:shadow-[0_14px_28px_-8px_rgba(98,87,245,0.65)]',
        secondary:
          'bg-[#EEF0FF] text-[#17213D] hover:bg-[#E2E5FE] border border-[#D8DCF5]',
        outline:
          'border border-[#DCE0F4] bg-white text-[#17213D] shadow-xs hover:bg-[#F7F7FF] hover:border-[#6257F5]/40',
        ghost:
          'text-[#4A5370] hover:bg-[#EEF0FF]/70 hover:text-[#17213D]',
        destructive:
          'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
        success:
          'bg-[#10B981] text-white shadow-[0_10px_22px_-8px_rgba(16,185,129,0.5)] hover:bg-[#0EA572]',
      },
      size: {
        default: 'h-11 px-5 py-2.5',
        sm: 'h-9 rounded-lg px-3.5 text-xs',
        lg: 'h-12 rounded-xl px-6 text-base',
        icon: 'h-9 w-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
