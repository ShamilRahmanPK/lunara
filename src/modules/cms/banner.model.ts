import mongoose, { Schema, model, models } from 'mongoose';
import { type Image, imageSchema } from '@/lib/image-schema';

export type BannerDoc = {
  image: Image;
  mobileImage?: Image;
  link?: string;
  position: 'home_hero' | 'home_strip';
  sortOrder: number;
  isActive: boolean;
};

const bannerSchema = new Schema<BannerDoc>(
  {
    image: { type: imageSchema, required: true },
    mobileImage: imageSchema,
    link: String,
    position: { type: String, enum: ['home_hero', 'home_strip'], required: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
bannerSchema.index({ position: 1, isActive: 1, sortOrder: 1 });

export const Banner =
  (models.Banner as mongoose.Model<BannerDoc>) || model<BannerDoc>('Banner', bannerSchema);
