import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Menu, ShieldCheck, X } from 'lucide-react';
import { PAYFLOW_NAV_ITEMS, PayFlowBrandLogo } from '@/components/layout/Sidebar';
import { useSectionNavigation } from '@/hooks/useSectionNavigation';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import { cn } from '@/utils/cn';

const SECTION_TITLES = {
  overview: 'Overview',
  payment: 'Make Payment',
  transactions: 'Transactions',
} as const;

export function Navbar() {
  const { activeSection, navigateToSection } = useSectionNavigation();
  const isMobileMenuOpen = usePayFlowStore((s) => s.isMobileMenuOpen);
  const setMobileMenuOpen = usePayFlowStore((s) => s.setMobileMenuOpen);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen, setMobileMenuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8E8F4] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Logo + Hamburger | Desktop Active Breadcrumb */}
        <div className="flex items-center gap-3">
          <div className="lg:hidden">
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                navigateToSection('overview');
              }}
              className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50"
            >
              <PayFlowBrandLogo />
            </a>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <span className="text-xs font-medium text-[#566176]">PayFlow</span>
            <span className="text-xs text-[#CBD5E1]" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-semibold text-[#17213D]">
              {SECTION_TITLES[activeSection]}
            </span>
          </div>
        </div>

        {/* Center: Compact Tablet Nav Pills (768px) */}
        <nav
          aria-label="Tablet section navigation"
          className="hidden items-center gap-1 rounded-full border border-[#E8E8F4] bg-[#F7F7FF] p-1 md:flex lg:hidden"
        >
          {PAYFLOW_NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToSection(item.id)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50',
                  isActive
                    ? 'bg-white text-[#6257F5] shadow-2xs'
                    : 'text-[#566176] hover:text-[#17213D]'
                )}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Secure indicator, Profile placeholder, Mobile Menu button */}
        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/8 px-3 py-1 text-xs font-semibold text-[#0F8A61] sm:inline-flex">
            <Lock className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Secure Checkout</span>
          </div>

          <div
            aria-label="Profile workspace"
            className="hidden items-center gap-2.5 rounded-full border border-[#E8E8F4] bg-white py-1 pl-1.5 pr-3 sm:flex"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#6257F5] to-[#8B5CF6] text-[11px] font-bold text-white">
              PF
            </span>
            <div className="hidden leading-tight xl:block">
              <p className="text-xs font-semibold text-[#17213D]">Alex Rivera</p>
              <p className="text-[10px] text-[#566176]">Sandbox Merchant</p>
            </div>
          </div>

          {/* Mobile compact menu toggle (< 768px) */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E8F4] bg-white text-[#17213D] transition-colors hover:bg-[#F7F7FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50 md:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile accessible dropdown navigation */}
      <AnimatePresence>
        {isMobileMenuOpen ? (
          <motion.div
            id="mobile-nav-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden border-t border-[#E8E8F4] bg-white md:hidden"
          >
            <nav aria-label="Mobile navigation" className="space-y-1 px-4 py-3">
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
                      'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6257F5]/50',
                      isActive
                        ? 'bg-[#6257F5]/10 text-[#6257F5]'
                        : 'text-[#566176] hover:bg-[#F7F7FF] hover:text-[#17213D]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="mt-2 flex items-center justify-between rounded-xl border border-[#E8E8F4] bg-[#F7F7FF] px-3.5 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-[#17213D]">
                  <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                  <span>Secure Checkout</span>
                </span>
                <span className="font-medium text-[#566176]">Simulation</span>
              </div>
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
