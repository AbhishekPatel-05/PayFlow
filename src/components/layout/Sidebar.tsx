import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  CreditCard,
  LayoutDashboard,
} from 'lucide-react';
import { useSectionNavigation } from '@/hooks/useSectionNavigation';
import type { NavSectionId } from '@/types/payment';
import { cn } from '@/utils/cn';

export const PAYFLOW_NAV_ITEMS: ReadonlyArray<{
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'payment', label: 'Make Payment', icon: CreditCard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
];

export function PayFlowBrandLogo() {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6257F5] via-[#8B5CF6] to-[#22D3EE] text-white shadow-[0_8px_20px_-6px_rgba(98,87,245,0.65)]"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M7 5.5h5.5a4.5 4.5 0 0 1 0 9H10v4H7v-13Zm3 2.8v3.4h2.5a1.7 1.7 0 0 0 0-3.4H10Z"
            fill="currentColor"
          />
          <circle cx="17.5" cy="17.5" r="2" fill="#22D3EE" />
        </svg>
      </span>
      <div className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-tight text-[#17213D]">
          PayFlow
        </span>
        <span className="mt-0.5 text-[11px] font-medium text-[#566176]">
          Payment Gateway UI
        </span>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { activeSection, navigateToSection } = useSectionNavigation();

  return (
    <aside
      aria-label="Sidebar navigation"
      className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:justify-between lg:border-r lg:border-[#E8E8F4] lg:bg-white/95 lg:px-4 lg:py-6 lg:backdrop-blur-md"
    >
      <div className="space-y-8">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            navigateToSection('overview');
          }}
          className="inline-flex rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
        >
          <PayFlowBrandLogo />
        </a>

        <nav aria-label="Main menu" className="space-y-1.5">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#566176] uppercase">
            Workspace
          </p>
          {PAYFLOW_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50',
                  isActive
                    ? 'text-[#6257F5]'
                    : 'text-[#566176] hover:bg-[#F7F7FF] hover:text-[#17213D]'
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="payflow-sidebar-active"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-[#6257F5]/15 bg-[#6257F5]/8"
                    aria-hidden="true"
                  />
                ) : null}
                <Icon
                  className={cn(
                    'relative z-10 h-4 w-4 shrink-0',
                    isActive ? 'text-[#6257F5]' : 'text-[#566176]'
                  )}
                />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
