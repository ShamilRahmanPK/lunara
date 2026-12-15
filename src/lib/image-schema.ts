import { Schema } from 'mongoose';

export type Image = { publicId: string; url: string; alt?: string; width?: number; height?: number };

export const imageSchema = new Schema<Image>(
  {
    publicId: { type: String, required: true },
    url: { type: String, required: true },
    alt: String,
    width: Number,
    height: Number,
  },
  { _id: false },
);
