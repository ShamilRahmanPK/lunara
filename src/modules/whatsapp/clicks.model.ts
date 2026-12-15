import mongoose, { Schema, model, models, type Types } from 'mongoose';

export type WhatsappClickDoc = {
  productId: Types.ObjectId;
  sku?: string;
  page: string;
  referrer?: string;
  userAgent?: string;
  at: Date;
};

const clickSchema = new Schema<WhatsappClickDoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    sku: String,
    page: { type: String, required: true },
    referrer: String,
    userAgent: String,
    at: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true },
);
clickSchema.index({ productId: 1, at: -1 });
clickSchema.index({ at: -1 });

export const WhatsappClick =
  (models.WhatsappClick as mongoose.Model<WhatsappClickDoc>) ||
  model<WhatsappClickDoc>('WhatsappClick', clickSchema);
