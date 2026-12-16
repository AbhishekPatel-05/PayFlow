# PayFlow — Payment Gateway Dashboard

A responsive fintech payment gateway demonstration built with **React**, **TypeScript**, and **Vite** for the DScribe React.js Developer Internship assignment.

> **Demonstration Only**: PayFlow is a frontend simulation project. It does **not** connect to any real payment processor or process real financial transactions.

---

## 1. Project Overview

PayFlow simulates an end-to-end card checkout workflow entirely on the client side. Users can enter card details with real-time validation and live masked card preview, submit simulated payments with realistic randomized approval/decline/delay outcomes, recover from network-like timeouts (`AbortController` at 6 seconds) via a 3-attempt retry mechanism, inspect currency-separated analytics, and review sanitized transaction receipts persisted in browser `localStorage`.

---

## 2. Features

- **Card Validation & Detection**: Real-time and on-blur validation powered by React Hook Form + Zod (`@hookform/resolvers`), including Luhn checksum verification, current-month expiry checking, and cardholder name checks.
- **Visa, Mastercard & Amex Support**: Automatic IIN pattern detection (`4` for Visa, `51–55` & `2221–2720` for Mastercard, `34`/`37` for American Express), 4-digit spacing, and network-specific CVV rules (3 digits for Visa/Mastercard, 4 digits for Amex).
- **Live Card Preview**: Interactive, animated card preview showing cardholder name, masked digits (only the last 4 digits reveal once entered), expiry date, EMV chip illustration, and network badge—never exposing CVV on the preview.
- **INR and USD Support**: Currency selector switching between Indian Rupee (`INR`, `en-IN`) and US Dollar (`USD`, `en-US`) with live `Payment Summary` calculation and separate dashboard totals.
- **Mock Payment Lifecycle**: Asynchronous gateway simulator (`60%` success at ~2s, `25%` decline at ~2s, `15%` delayed 8s response) transitioning cleanly across `IDLE`, `PROCESSING`, `SUCCESS`, `FAILED`, and `TIMEOUT`.
- **Success, Failure & Timeout States**: Distinct accessible result views, readable decline explanations, and a 6-second client `AbortController` timeout guard that ignores stale late responses.
- **Retry Mechanism**: Up to 3 attempts per transaction, reusing the original `TXN-XXXXXXXX` ID across failures/timeouts and disabling retry after the third unsuccessful attempt.
- **Transaction History**: Newest-first ledger table and mobile cards featuring status filters (`All`, `Success`, `Failed`, `Timeout`) with live counts, copyable Transaction IDs, receipt details modal, and confirmation-gated Clear History.
- **LocalStorage Persistence**: Versioned storage (`payflow_transactions_v1`) with strict record sanitization, deduplication, and corruption/exception recovery.
- **Responsive Interface**: Tailored for `375px` mobile, `768px` tablet, `1024px` laptop, and `1280px` desktop with zero horizontal overflow, accessible labels (`aria-describedby`), WCAG AA text contrast, and `prefers-reduced-motion` support.
- **Input Validation & Security Protections**: Automatic clearing of raw card numbers and CVV on payment success, reset, and form unmount; React `ErrorBoundary` fallback; and Vercel HTTP security headers (`vercel.json`).

---

## 3. Tech Stack

- **Framework & Build**: React 19, TypeScript 7, Vite 8
- **Styling & UI Primitives**: Tailwind CSS v4, Radix UI (`Dialog`, `Label`, `Select`, `Slot`, `Tooltip`), `class-variance-authority`, `clsx`, `tailwind-merge`
- **Forms & Validation**: React Hook Form 7, Zod 4, `@hookform/resolvers`
- **State Management**: Zustand 5
- **Animation, Icons & Notifications**: Framer Motion 15, Lucide React, Sonner, `date-fns`
- **Testing**: Vitest 5

---

## 4. Screenshots

> Screenshot placeholders are listed below; image files have not been captured/added to the repository yet.

| View | Placeholder |
| --- | --- |
| **Dashboard Overview (Desktop)** | `<!-- Add screenshot: docs/screenshots/dashboard-desktop.png -->` |
| **Payment Form & Live Card Preview** | `<!-- Add screenshot: docs/screenshots/payment-form.png -->` |
| **Successful Payment State** | `<!-- Add screenshot: docs/screenshots/payment-success.png -->` |
| **Transaction History & Receipt Details** | `<!-- Add screenshot: docs/screenshots/transaction-history.png -->` |
| **Mobile Responsive Layout (375px)** | `<!-- Add screenshot: docs/screenshots/mobile-375px.png -->` |

---

## 5. Installation Instructions

### Prerequisites

- Node.js 20+ (verified on Node v24.4.1)
- `pnpm` (recommended, matches committed `pnpm-lock.yaml`) or `npm`

### Local Development

```bash
# Clone the repository
git clone <your-repository-url>
cd <repository-folder>

# Install dependencies (or use: pnpm install)
npm install

# Start the development server
npm run dev
```

---

## 6. Testing Instructions

```bash
# Run the complete Vitest suite
npm test

# Run strict TypeScript typechecking
npm run typecheck

# Create a production build
npm run build

# Preview the production bundle locally
npm run preview
```

---

## 7. Production Deployment

PayFlow is configured for static single-page deployment on **Vercel** via [vercel.json](./vercel.json):

- **Framework Preset**: Vite
- **Build Command**: `npm run build` (`tsc --noEmit && vite build`)
- **Output Directory**: `dist`
- **Environment Variables**: None required
- **SPA Routing & Headers**: `vercel.json` includes client-side fallback rewrites (`/(.*) -> /index.html`) and HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, and `Content-Security-Policy`).

---

## 8. Architecture

```text
src/
├── assets/                   # Vector brand emblem (payflow-mark.svg)
├── components/
│   ├── layout/               # AppLayout, Navbar, Sidebar, ErrorBoundary
│   ├── payment/              # PaymentForm, CardPreview, PaymentSummary, PaymentResultView, RetryButton, modular input fields
│   ├── transactions/         # TransactionHistory, TransactionTable, TransactionDetails, TransactionStatusBadge
│   └── ui/                   # Reusable Radix UI + Tailwind primitives (Button, Card, Input, Label, Select, Dialog, Badge, Tooltip)
├── hooks/
│   ├── usePaymentLifecycle.ts # Coordinates AbortController, 6s timeout, double-submit lock, and stale-response guards
│   └── useSectionNavigation.ts# Smooth section scrolling and focus handling
├── pages/
│   └── Dashboard.tsx         # Main workspace combining live statistics, checkout, and transaction history
├── services/
│   ├── mockGateway.ts        # Simulated async payment gateway with AbortSignal cancellation
│   └── transactionStorage.ts # Versioned localStorage persistence (payflow_transactions_v1) and sanitization
├── store/
│   └── usePayFlowStore.ts    # Zustand store for navigation, lifecycle state, retry attempts, and history sync
├── types/
│   └── payment.ts            # Strict TypeScript domain models and interfaces
├── utils/
│   ├── cardDetection.ts      # Visa, Mastercard, and Amex IIN detection & network rules
│   ├── cardFormatting.ts     # 4-digit spacing, masked preview grouping, MM/YY formatting
│   ├── cardValidation.ts     # Luhn check, cardholder name, CVV, and monetary validators
│   ├── currencyFormatting.ts # INR (en-IN) and USD (en-US) formatting
│   ├── expiryValidation.ts   # Expiry parsing and current-date expiration comparison
│   ├── paymentSchema.ts      # Centralized cross-field Zod schema
│   ├── transactionId.ts      # Readable non-sensitive TXN-XXXXXXXX generator
│   └── transactionStats.ts   # Currency-separated dashboard statistic calculations
└── __tests__/                # Vitest unit, lifecycle, persistence, security, QA regression, and end-to-end tests
```

---

## 9. Security Notice

- **Mock gateway only**: All authorizations, declines, and timeouts are simulated locally inside `src/services/mockGateway.ts`.
- **No real transactions**: No real money is moved and no live payment network or SDK is connected.
- **Never enter real payment credentials**: Use synthetic test numbers only; do not enter real personal or bank card details.
- **Transaction history is stored locally**: Sanitized receipts (excluding full card numbers, CVV, and authorization codes) are stored in browser `localStorage` under `payflow_transactions_v1`.
- **LocalStorage is user-controlled and not tamper-proof**: Browser storage can be inspected or modified locally via DevTools and is strictly demonstration state, not authoritative financial data.
- **No backend authentication or authorization exists**: There is no server, database, or user account layer. This project does not claim PCI-DSS compliance or production banking certification.

---

## 10. License

No license is currently bundled in this repository. The repository owner must select and add an explicit `LICENSE` file (for example, MIT or Apache-2.0) before granting third-party reuse rights.
