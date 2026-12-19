import mongoose, { Schema, model, models, type Types } from 'mongoose';
import { type Image, imageSchema } from '@/lib/image-schema';

/* ---------- Category ---------- */
export type CategoryDoc = {
  name: string;
  slug: string;
  codePrefix: string;
  parentId?: Types.ObjectId;
  image?: Image;
  sortOrder: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

const categorySchema = new Schema<CategoryDoc>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    codePrefix: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      match: /^[A-Z]{1,2}$/,
    },
    parentId: { type: Schema.Types.ObjectId, ref: 'Category' },
    image: imageSchema,
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Category =
  (models.Category as mongoose.Model<CategoryDoc>) || model<CategoryDoc>('Category', categorySchema);

/* ---------- Product ---------- */
export type Variant = {
  sku: string;
  size?: string;
  color?: string;
  price?: number;
  stock: number;
};

export type ProductDoc = {
  title: string;
  slug: string;
  code: string;
  description: string;
  categoryId: Types.ObjectId;
  tags: string[];
  material?: string;
  isAntiTarnish: boolean;
  images: Image[];
  video?: { publicId: string; url: string };
  price: number;
  compareAtPrice?: number;
  variants: Variant[];
  weightGrams: number;
  dimensionsCm?: { l: number; b: number; h: number };
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  seo?: { title?: string; description?: string };
  soldCount: number;
  createdAt?: Date;
  updatedAt?: Date;
};

const paise = { type: Number, min: 0, validate: Number.isInteger };

const variantSchema = new Schema<Variant>(
  {
    sku: { type: String, required: true },
    size: String,
    color: String,
    price: paise,
    stock: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
  },
  { _id: false },
);

const productSchema = new Schema<ProductDoc>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    tags: { type: [String], default: [] },
    material: String,
    isAntiTarnish: { type: Boolean, default: false },
    images: { type: [imageSchema], default: [] },
    video: new Schema({ publicId: String, url: String }, { _id: false }),
    price: { ...paise, required: true },
    compareAtPrice: paise,
    variants: {
      type: [variantSchema],
      validate: [(v: Variant[]) => v.length >= 1, 'A product needs at least one variant'],
    },
    weightGrams: { type: Number, required: true, min: 0.1 },
    dimensionsCm: new Schema({ l: Number, b: Number, h: Number }, { _id: false }),
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    seo: new Schema({ title: String, description: String }, { _id: false }),
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);
productSchema.index({ 'variants.sku': 1 }, { unique: true });
productSchema.index({ categoryId: 1, isActive: 1 });
productSchema.index({ title: 'text', tags: 'text', code: 'text' });

export const Product =
  (models.Product as mongoose.Model<ProductDoc>) || model<ProductDoc>('Product', productSchema);
