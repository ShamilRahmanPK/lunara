import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';
import { objectId } from '../catalog/schemas';
import { ORDER_STATUSES } from './status-machine';

const phone = z
  .string()
  .transform((s, ctx) => {
    const p = normalizePhone(s);
    if (!p) ctx.addIssue({ code: 'custom', message: 'Invalid phone number' });
    return p ?? '';
  });

export const manualOrderInput = z.object({
  customer: z.object({ name: z.string().trim().min(1), phone, email: z.string().email().optional() }),
  address: z.object({
    name: z.string().trim().min(1),
    phone,
    line1: z.string().trim().min(1),
    line2: z.string().trim().optional(),
    city: z.string().trim().min(1),
    district: z.string().trim().optional(),
    state: z.string().trim().min(1),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
  }),
  items: z
    .array(
      z.object({
        sku: z.string().min(1),
        qty: z.number().int().min(1),
        priceOverride: z.number().int().min(0).optional(), // paise
      }),
    )
    .min(1),
  paymentMethod: z.enum(['upi_manual', 'bank_transfer', 'cash']),
  paymentReference: z.string().trim().optional(),
  shippingFee: z.number().int().min(0).optional(), // default from settings
  discount: z.number().int().min(0).default(0),
  notes: z.string().trim().optional(),
  force: z.boolean().default(false),
});
export type ManualOrderInput = z.infer<typeof manualOrderInput>;

export const statusChangeInput = z.object({
  to: z.enum(ORDER_STATUSES),
  note: z.string().trim().optional(),
  trackingNumber: z.string().trim().optional(),
  restock: z.boolean().optional(),
});
export type StatusChangeInput = z.infer<typeof statusChangeInput>;

export { objectId };

export const orderListQuery = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const orderDetailsPatch = z
  .object({
    address: z.object({
      name: z.string().trim().min(1),
      phone,
      line1: z.string().trim().min(1),
      line2: z.string().trim().optional(),
      city: z.string().trim().min(1),
      district: z.string().trim().optional(),
      state: z.string().trim().min(1),
      pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    }),
    notes: z.string().trim(),
    shipping: z.object({
      carrier: z.enum(['india_post', 'shiprocket']),
      courierName: z.string().trim(),
      trackingNumber: z.string().trim(),
      trackingUrl: z.string().trim(),
    }).partial(),
  })
  .partial();
