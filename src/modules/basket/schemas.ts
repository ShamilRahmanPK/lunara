import { z } from 'zod';
import { objectId } from '../catalog/schemas';

export const MAX_LINES = 20;
export const MAX_QTY = 10;

export const basketInput = z.object({
  items: z
    .array(z.object({ productId: objectId, sku: z.string().max(60).optional(), qty: z.number().int().min(1).max(MAX_QTY) }))
    .min(1, 'Your basket is empty')
    .max(MAX_LINES),
});
export type BasketInput = z.infer<typeof basketInput>;
