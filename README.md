# PayFlow — Payment Gateway Dashboard

A responsive fintech payment gateway demonstration built with **React, TypeScript, and Vite** as part of the **DScribe React.js Developer Internship** assignment.

<p align="center">
  <a href="https://pay-flow-bice.vercel.app/">
    <strong>🚀 View Live Demo</strong>
  </a>
</p>

> **Demonstration Only:** PayFlow is a frontend payment simulation. It does not connect to a real payment processor or process actual financial transactions. Do not enter real card details.

---

## Overview

PayFlow simulates an end-to-end card checkout experience entirely on the client side. It provides real-time card validation, a live card preview, simulated payment outcomes, retry handling, and persistent transaction history.

The application also demonstrates practical frontend engineering concepts, including form validation, state management, asynchronous operations, timeout handling, data sanitization, responsive UI design, and automated testing.

## Features

### 💳 Card Validation & Detection
- Real-time and on-blur validation using React Hook Form and Zod.
- Luhn checksum verification and expiry-date validation.
- Automatic detection of Visa, Mastercard, and American Express.
- Automatic card-number formatting with four-digit spacing.
- Network-specific CVV validation: 3 digits for Visa/Mastercard and 4 digits for Amex.

### 💳 Live Card Preview
- Interactive card preview with masked card details.
- Displays cardholder name, expiry date, and detected card network.
- Reveals only the last four digits of the card number.
- CVV is never displayed in the preview.

### 💱 Currency Support
- Supports Indian Rupee (INR) and US Dollar (USD).
- Currency-aware amount formatting using `Intl.NumberFormat`.
- Live payment summary and currency-separated dashboard statistics.

### ⚡ Mock Payment Lifecycle
- Simulated payment outcomes:
  - **60%** — Successful payment (~2 seconds).
  - **25%** — Payment declined (~2 seconds).
  - **15%** — Delayed response (8 seconds).
- Handles Idle, Processing, Success, Failed, and Timeout states.
- Uses `AbortController` with a 6-second timeout guard.
- Prevents duplicate submissions and ignores stale responses.

### 🔄 Retry Mechanism
- Supports up to 3 attempts per transaction.
- Reuses the same transaction ID across retries.
- Prevents duplicate transaction-history entries.
- Disables retry after the maximum number of attempts.

### 📊 Transaction History
- Displays transactions in newest-first order.
- Includes Success, Failed, and Timeout status filters with live counts.
- Provides copyable transaction IDs and detailed receipt views.
- Includes confirmation before clearing transaction history.
- Responsive table and mobile-friendly card layouts.

### 💾 LocalStorage Persistence
- Versioned browser storage using `payflow_transactions_v1`.
- Sanitizes transaction records before persistence.
- Handles duplicate records and corrupted storage gracefully.
- Stores only masked card information, never full card numbers or CVV.

### 📱 Responsive & Accessible UI
- Responsive layouts for mobile, tablet, and desktop.
- Tested design targets: 375px, 768px, 1024px, and 1280px.
- Accessible form labels and validation descriptions.
- Keyboard-friendly interactions and reduced-motion support.
- React Error Boundary for graceful UI error handling.

---

## Tech Stack

| Category | Technologies |
|---|---|
| Framework | React 19, TypeScript 7 |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| UI Components | Radix UI |
| Form Management | React Hook Form |
| Validation | Zod 4, `@hookform/resolvers` |
| State Management | Zustand 5 |
| Animations | Framer Motion 15 |
| Icons | Lucide React |
| Notifications | Sonner |
| Date Utilities | date-fns |
| Testing | Vitest 5 |

---

## Getting Started

### Prerequisites
- Node.js 20 or later
- npm or pnpm

### Installation

```bash
# Clone the repository
git clone <your-repository-url>

# Navigate to the project directory
cd <repository-folder>

# Install dependencies
npm install

# Start the development server
npm run dev
```

The application will be available at the local URL displayed by Vite, usually `http://localhost:5173`.

---

## Running Tests

The project includes automated tests covering validation, payment lifecycle, transaction persistence, security, and regression scenarios.

```bash
# Run the complete test suite
npm test

# Run TypeScript typechecking
npm run typecheck

# Create a production build
npm run build

# Preview the production build locally
npm run preview
```

---

## Deployment

PayFlow is deployed on **Vercel**.

**Live Application:** https://pay-flow-bice.vercel.app/

The project includes a `vercel.json` configuration for single-page application routing and HTTP security headers.

| Configuration | Value |
|---|---|
| Platform | Vercel |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variables | None required |

---

## Project Structure

```text
src/
├── assets/                  # Brand assets
├── components/
│   ├── layout/              # App layout, navigation, error boundary
│   ├── payment/             # Payment form, card preview, result views
│   ├── transactions/        # Transaction history and receipt details
│   └── ui/                  # Reusable UI components
├── hooks/
│   ├── usePaymentLifecycle.ts
│   └── useSectionNavigation.ts
├── pages/
│   └── Dashboard.tsx
├── services/
│   ├── mockGateway.ts
│   └── transactionStorage.ts
├── store/
│   └── usePayFlowStore.ts
├── types/
│   └── payment.ts
├── utils/
│   ├── cardDetection.ts
│   ├── cardFormatting.ts
│   ├── cardValidation.ts
│   ├── currencyFormatting.ts
│   ├── expiryValidation.ts
│   ├── paymentSchema.ts
│   ├── transactionId.ts
│   └── transactionStats.ts
└── __tests__/               # Automated test suites
```

---

## Security & Limitations

- **Simulation only:** All payment approvals, declines, and timeouts are generated by a local mock gateway.
- **No real payment processing:** No payment SDK, live payment network, or financial transaction is involved.
- **Synthetic card details only:** Never enter actual personal or bank card information.
- **Sensitive data protection:** Full card numbers, CVV, and authorization codes are not persisted in localStorage.
- **Local browser storage:** Transaction history is stored locally and can be inspected or modified through browser developer tools.
- **No backend authentication:** The application has no server-side authentication, authorization, or database.
- **No PCI DSS claim:** This is an educational demonstration, not a production-ready payment system.

---

## License

No license is currently included. Third-party reuse rights have not been granted through an explicit open-source license.
