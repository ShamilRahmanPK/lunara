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
};

export const DEFAULT_WA_TEMPLATE =
  "Hi Lunara, I'd like to order:\n{title} ({code}){variant}\nPrice: {price}\n{url}";
export const DEFAULT_TRACKING_TEMPLATE =
  'Hi {name}, your Lunara order {orderNumber} has been posted. India Post tracking number: {trackingNumber}. Track here: {trackingLink}';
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
  },
  { timestamps: true },
);

export const Settings =
  (models.Settings as mongoose.Model<SettingsDoc>) ||
  model<SettingsDoc>('Settings', settingsSchema);
