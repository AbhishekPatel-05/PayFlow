import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '@/App';
import { CardPreview } from '@/components/payment/CardPreview';
import { PaymentSummary } from '@/components/payment/PaymentSummary';
import { usePayFlowStore } from '@/store/usePayFlowStore';

describe('PayFlow Phase 3 UI & Privacy Behavior', () => {
  beforeEach(() => {
    usePayFlowStore.setState({
      activeSection: 'overview',
      isMobileMenuOpen: false,
      transactions: [],
      selectedTransaction: null,
    });
  });

  it('keeps Pay Securely disabled initially and preserves accessible labels & responsive order', () => {
    const html = renderToStaticMarkup(createElement(App));

    expect(html).toContain('PayFlow');
    expect(html).toContain('New Payment');
    expect(html).toContain('placeholder="1234 5678 9012 3456"');
    expect(html).toContain('placeholder="MM/YY"');
    expect(html).toContain('placeholder="•••"');
    expect(html).toContain('placeholder="0.00"');
    expect(html).toContain('Your payment details are handled securely.');
    expect(html).toContain('Pay Securely');
    expect(html).toContain('disabled=""');
    expect(html).toContain('order-1 space-y-5 lg:order-2');
    expect(html).toContain('order-2 space-y-5 lg:order-1');
  });

  it('never exposes full sensitive card digits or CVV in CardPreview', () => {
    const html = renderToStaticMarkup(
      createElement(CardPreview, {
        cardholderName: 'Alex Rivera',
        cardNumber: '4242 5678 9012 3456',
        expiryDate: '08/29',
        network: 'visa',
      })
    );

    const textContent = html.replace(/<[^>]+>/g, '');

    expect(textContent).toContain('ALEX RIVERA');
    expect(textContent).toContain('08/29');
    expect(textContent).toContain('VISA');
    expect(textContent).toContain('••••••••••••3456');
    expect(textContent).not.toContain('4242');
    expect(textContent).not.toContain('5678');
    expect(textContent).not.toContain('9012');
    expect(textContent).not.toContain('CVV');
  });

  it('dynamically formats PaymentSummary when switching between INR and USD', () => {
    const inrHtml = renderToStaticMarkup(
      createElement(PaymentSummary, { amountInput: '2499.50', currency: 'INR' })
    );
    expect(inrHtml).toContain('2,499.50');
    expect(inrHtml).toContain('INR (₹)');

    const usdHtml = renderToStaticMarkup(
      createElement(PaymentSummary, { amountInput: '149.50', currency: 'USD' })
    );
    expect(usdHtml).toContain('$149.50');
    expect(usdHtml).toContain('USD ($)');
  });
});
