import { describe, expect, it } from 'vitest';
import { DEFAULT_TRACKING_TEMPLATE, DEFAULT_WA_TEMPLATE } from '../cms/settings.model';
import { buildProductMessage, buildProductWaUrl, buildTrackingWaUrl, buildWaUrl, variantLabel } from './link';

const product = { title: 'Gold Hoops', code: 'LN-E101', pricePaise: 49900, url: 'https://lunara.in/p/gold-hoops' };

describe('whatsapp links', () => {
  it('builds the default product message', () => {
    expect(buildProductMessage(DEFAULT_WA_TEMPLATE, { ...product, variantLabel: 'Medium, Gold' })).toBe(
      "Hi Lunara, I'd like to order:\nGold Hoops (LN-E101) - Medium, Gold\nPrice: ₹499\nhttps://lunara.in/p/gold-hoops",
    );
  });
  it('omits the variant part when there is none', () => {
    expect(buildProductMessage(DEFAULT_WA_TEMPLATE, product)).toContain('Gold Hoops (LN-E101)\nPrice');
  });
  it('builds wa.me url without the + and with encoded text', () => {
    const url = buildProductWaUrl({ whatsappNumber: '+919876543210', whatsappMessageTemplate: DEFAULT_WA_TEMPLATE }, product);
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(decodeURIComponent(url.split('text=')[1]!)).toContain('LN-E101');
    expect(url).not.toContain(' ');
  });
  it('builds tracking message to the customer number', () => {
    const url = buildTrackingWaUrl(
      { trackingMessageTemplate: DEFAULT_TRACKING_TEMPLATE, trackingLink: 'https://www.indiapost.gov.in' },
      { customerName: 'Anu', customerPhone: '+919000000001', orderNumber: 'LUN-10001', trackingNumber: 'EE123IN' },
    );
    expect(url.startsWith('https://wa.me/919000000001?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Hi Anu, your Lunara order LUN-10001 has been posted. India Post tracking number: EE123IN.');
  });
  it('leaves unknown placeholders alone and labels variants', () => {
    expect(buildWaUrl('+911', 'a {x}')).toContain(encodeURIComponent('a {x}'));
    expect(variantLabel({ size: '7', color: 'Gold' })).toBe('7, Gold');
    expect(variantLabel({})).toBe('');
  });
});
