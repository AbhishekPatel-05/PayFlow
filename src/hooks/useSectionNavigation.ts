import { useCallback } from 'react';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { NavSectionId } from '@/types/payment';

export function useSectionNavigation() {
  const activeSection = usePayFlowStore((s) => s.activeSection);
  const setActiveSection = usePayFlowStore((s) => s.setActiveSection);
  const setMobileMenuOpen = usePayFlowStore((s) => s.setMobileMenuOpen);

  const navigateToSection = useCallback(
    (sectionId: NavSectionId) => {
      setActiveSection(sectionId);
      setMobileMenuOpen(false);

      if (typeof document !== 'undefined') {
        const target = document.getElementById(sectionId);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });

        if (sectionId === 'payment') {
          window.requestAnimationFrame(() => {
            const nameInput = document.getElementById('cardholder-name');
            if (nameInput && nameInput.offsetParent !== null) {
              nameInput.focus({ preventScroll: true });
            } else {
              const statusPanel = target?.querySelector<HTMLElement>('[role="region"]');
              statusPanel?.focus({ preventScroll: true });
            }
          });
        }
      }
    },
    [setActiveSection, setMobileMenuOpen]
  );

  return {
    activeSection,
    navigateToSection,
  };
}
