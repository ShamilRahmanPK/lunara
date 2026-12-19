import mongoose, { Schema, model, models } from 'mongoose';
import { type Image, imageSchema } from '@/lib/image-schema';

export type SettingsDoc = {
  storeName: string;
  whatsappNumber: string;
  whatsappMessageTemplate: string;
  trackingMessageTemplate: string;
  trackingLink: string;
  upiId?: string;
  upiQrImage?: Image;
  shippingFee: number;
  freeShippingAbove?: number;
  contact: { email?: string; phone?: string; address?: string; instagram?: string };
  lowStockThreshold: number;
  deliveryEstimate?: string;
  returnsPolicy?: string;
};

export const DEFAULT_WA_TEMPLATE =
  "Hi Lunara, I'd like to order:\n{title} ({code}){variant}\nPrice: {price}\n{url}";
export const DEFAULT_TRACKING_TEMPLATE =
  'Hi {name}, your Lunara order {orderNumber} has been posted. India Post tracking number: {trackingNumber}. Track here: {trackingLink}';
export const DEFAULT_DELIVERY_ESTIMATE = '3 to 7 working days';
/** Paragraphs separated by a blank line. The owner can edit this in Settings. */
export const DEFAULT_RETURNS_POLICY = [
  'We want you to love your jewellery. If your piece arrives damaged, or it is not the piece you ordered, we will make it right.',
  'Message us on WhatsApp within 48 hours of delivery with your order number and clear photos. A short video of you opening the parcel helps us sort it out faster.',
  'Because jewellery is worn close to the body, we cannot take returns or exchanges for a change of mind, or for small colour differences caused by your screen. Please ask us anything about size, colour or style before you order.',
  'If we agree to a return, we pay the return postage, because the mistake is ours. Once we have the piece back, we refund the amount you paid for it to the same UPI ID or bank account within 5 to 7 working days.',
].join('\n\n');
export const DEFAULT_TRACKING_LINK = 'https://www.indiapost.gov.in';

const settingsSchema = new Schema<SettingsDoc>(
  {
    storeName: { type: String, required: true, default: 'Lunara' },
    whatsappNumber: { type: String, required: true },
    whatsappMessageTemplate: { type: String, required: true, default: DEFAULT_WA_TEMPLATE },
    trackingMessageTemplate: { type: String, required: true, default: DEFAULT_TRACKING_TEMPLATE },
    trackingLink: { type: String, required: true, default: DEFAULT_TRACKING_LINK },
    upiId: String,
    upiQrImage: imageSchema,
    shippingFee: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    freeShippingAbove: { type: Number, min: 0, validate: Number.isInteger },
    contact: {
      email: String,
      phone: String,
      address: String,
      instagram: String,
    },
    lowStockThreshold: { type: Number, required: true, min: 0, default: 2 },
    deliveryEstimate: { type: String, default: DEFAULT_DELIVERY_ESTIMATE },
    returnsPolicy: { type: String, default: DEFAULT_RETURNS_POLICY },
  },
  { timestamps: true },
);

export const Settings =
  (models.Settings as mongoose.Model<SettingsDoc>) ||
  model<SettingsDoc>('Settings', settingsSchema);
