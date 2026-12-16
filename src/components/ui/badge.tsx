import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#6257F5]/20 bg-[#6257F5]/10 text-[#4F44E5]',
        violet: 'border-[#8B5CF6]/20 bg-[#8B5CF6]/10 text-[#7C3AED]',
        cyan: 'border-[#22D3EE]/30 bg-[#22D3EE]/12 text-[#0E7490]',
        success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        danger: 'border-rose-200 bg-rose-50 text-rose-700',
        warning: 'border-amber-200 bg-amber-50 text-amber-800',
        processing: 'border-indigo-200 bg-indigo-50 text-[#6257F5]',
        outline: 'border-[#DCE0F4] bg-white text-[#4A5370]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
