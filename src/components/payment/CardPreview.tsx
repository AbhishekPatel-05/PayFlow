import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, Wifi } from 'lucide-react';
import { CardNetworkBadge } from '@/components/payment/CardNetworkBadge';
import { usePayFlowStore } from '@/store/usePayFlowStore';
import type { CardNetwork, PaymentLifecycleStatus } from '@/types/payment';
import { formatMaskedPreviewGroups } from '@/utils/cardFormatting';
import { cn } from '@/utils/cn';

interface CardPreviewProps {
  cardholderName: string;
  cardNumber: string;
  expiryDate: string;
  network: CardNetwork;
  maskedLast4?: string;
}

const NETWORK_SURFACE_GLOW: Record<CardNetwork, string> = {
  unknown: 'from-[#6257F5] via-[#7559F7] to-[#8B5CF6]',
  visa: 'from-[#4E46E5] via-[#6257F5] to-[#7C3AED]',
  mastercard: 'from-[#6257F5] via-[#8B5CF6] to-[#6D28D9]',
  amex: 'from-[#3F4CF0] via-[#6257F5] to-[#0EA5E9]',
};

const STATUS_LABELS: Record<
  PaymentLifecycleStatus,
  { text: string; dotClass: string }
> = {
  IDLE: { text: 'Masked Preview', dotClass: 'bg-[#10B981]' },
  PROCESSING: { text: 'Authorizing...', dotClass: 'bg-[#6257F5] animate-pulse' },
  SUCCESS: { text: 'Approved', dotClass: 'bg-[#10B981]' },
  FAILED: { text: 'Declined', dotClass: 'bg-[#EF4444]' },
  TIMEOUT: { text: 'Timed Out', dotClass: 'bg-[#F59E0B]' },
};

export function CardPreview({
  cardholderName,
  cardNumber,
  expiryDate,
  network,
  maskedLast4,
}: CardPreviewProps) {
  const paymentStatus = usePayFlowStore((s) => s.paymentStatus);
  const effectiveCardInput =
    maskedLast4 && !cardNumber
      ? `${'0'.repeat(network === 'amex' ? 11 : 12)}${maskedLast4}`
      : cardNumber;
  const maskedGroups = formatMaskedPreviewGroups(effectiveCardInput, network);
  const statusPill = STATUS_LABELS[paymentStatus];

  const displayName = cardholderName.trim()
    ? cardholderName.trim().toUpperCase()
    : 'CARDHOLDER NAME';
  const displayExpiry = expiryDate.trim() ? expiryDate.trim() : 'MM/YY';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-2.5"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="text-xs font-semibold tracking-wider text-[#566176] uppercase">
          Live Card Preview
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8F4] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#566176]">
          {paymentStatus === 'IDLE' ? (
            <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
          ) : (
            <span className={cn('h-2 w-2 rounded-full', statusPill.dotClass)} />
          )}
          <span>{statusPill.text}</span>
        </span>
      </div>

      <div aria-hidden="true" className="mx-auto w-full max-w-[420px]">
        <div
          className={cn(
            'relative flex aspect-[1.586/1] min-h-[205px] w-full flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br p-5 text-white shadow-[0_24px_52px_-16px_rgba(98,87,245,0.52),0_12px_24px_-12px_rgba(23,33,61,0.3)] ring-1 ring-white/25 transition-colors duration-300 sm:p-6',
            NETWORK_SURFACE_GLOW[network]
          )}
        >
          {/* Subtle Cyan Lighting Accents & Abstract Decorative Shapes */}
          <div className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-[#22D3EE]/28 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full bg-[#22D3EE]/18 blur-2xl" />

          <svg
            viewBox="0 0 420 265"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            fill="none"
            preserveAspectRatio="none"
          >
            <circle cx="355" cy="45" r="95" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="355" cy="45" r="145" stroke="#22D3EE" strokeWidth="1" />
            <path
              d="M-20 220 C 90 155, 220 250, 440 165"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          </svg>

          {/* Subtle frosted glass inner sheen */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17213D]/18 via-transparent to-white/12" />

          {/* Top Row: EMV Chip + Contactless + Network Badge */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 48 36"
                className="h-8 w-11 shrink-0 drop-shadow-xs"
              >
                <defs>
                  <linearGradient id="payflow-chip" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FEF3C7" />
                    <stop offset="45%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#D97706" />
                  </linearGradient>
                </defs>
                <rect
                  x="1"
                  y="1"
                  width="46"
                  height="34"
                  rx="6.5"
                  fill="url(#payflow-chip)"
                  stroke="#FFFBEB"
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                />
                <path
                  d="M1 12.5h14M1 23.5h14M33 12.5h14M33 23.5h14M16.5 1v34M31.5 1v34"
                  stroke="#92400E"
                  strokeOpacity="0.45"
                  strokeWidth="1.15"
                />
                <rect
                  x="19.5"
                  y="13"
                  width="9"
                  height="10"
                  rx="2"
                  fill="none"
                  stroke="#92400E"
                  strokeOpacity="0.45"
                  strokeWidth="1.1"
                />
              </svg>

              <Wifi className="h-4 w-4 rotate-90 text-white/80" />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={network}
                initial={{ opacity: 0, y: -4, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.94 }}
                transition={{ duration: 0.18 }}
              >
                <CardNetworkBadge network={network} variant="onCard" />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Center Row: Masked Card Number */}
          <div className="relative z-10 my-auto pt-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-base font-semibold tracking-[0.12em] tabular-nums sm:gap-x-3.5 sm:text-[21px]">
              {maskedGroups.map((group, groupIdx) => (
                <span key={groupIdx} className="inline-flex items-center">
                  {group.map((item, charIdx) => (
                    <motion.span
                      key={`${groupIdx}-${charIdx}-${item.kind}-${item.char}`}
                      initial={{ opacity: 0.65, y: 1.5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.12 }}
                      className={cn(
                        'inline-block',
                        item.kind === 'placeholder' && 'text-white/45',
                        item.kind === 'masked' && 'text-white',
                        item.kind === 'digit' && 'text-white drop-shadow-2xs'
                      )}
                    >
                      {item.char}
                    </motion.span>
                  ))}
                </span>
              ))}
            </div>
          </div>

          {/* Bottom Row: Cardholder Name & Expiry Date (CVV never exposed on preview) */}
          <div className="relative z-10 flex items-end justify-between gap-4">
            <div className="min-w-0 flex-1">
              <span className="block text-[9px] font-semibold tracking-[0.18em] text-white/70 uppercase">
                Cardholder
              </span>
              <motion.p
                key={displayName}
                initial={{ opacity: 0.75, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
                className="mt-0.5 truncate text-xs font-semibold tracking-wider text-white sm:text-sm"
              >
                {displayName}
              </motion.p>
            </div>

            <div className="shrink-0 text-right">
              <span className="block text-[9px] font-semibold tracking-[0.18em] text-white/70 uppercase">
                Expires
              </span>
              <motion.p
                key={displayExpiry}
                initial={{ opacity: 0.75, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
                className="mt-0.5 font-mono text-xs font-semibold tracking-wider text-white tabular-nums sm:text-sm"
              >
                {displayExpiry}
              </motion.p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
