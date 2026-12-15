import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const paise = z.number().int().min(0);

export const imageInput = z.object({
  publicId: z.string().min(1),
  url: z.string().url(),
  alt: z.string().optional(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
});

export const variantInput = z.object({
  size: z.string().trim().optional(),
  color: z.string().trim().optional(),
  price: paise.optional(),
  stock: z.number().int().min(0).default(0),
});

export const productInput = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().default(''),
  categoryId: objectId,
  tags: z.array(z.string().trim().toLowerCase()).default([]),
  material: z.string().optional(),
  isAntiTarnish: z.boolean().default(false),
  images: z.array(imageInput).default([]),
  video: z.object({ publicId: z.string(), url: z.string().url() }).optional(),
  price: paise,
  compareAtPrice: paise.optional(),
  variants: z.array(variantInput).default([]), // empty => one default variant
  weightGrams: z.number().int().min(1),
  dimensionsCm: z.object({ l: z.number(), b: z.number(), h: z.number() }).optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  seo: z.object({ title: z.string().optional(), description: z.string().optional() }).optional(),
});
export type ProductInput = z.infer<typeof productInput>;

// A patch must leave omitted fields alone. Zod's .partial() would still apply each field's default
// (images: [], variants: [], ...), silently wiping data, so defaults are stripped first.
const patchShape = Object.fromEntries(
  Object.entries(productInput.shape).map(([k, f]) => [k, (f instanceof z.ZodDefault ? f.unwrap() : f).optional()]),
) as unknown as { [K in keyof typeof productInput.shape]: z.ZodOptional<z.ZodType<z.output<(typeof productInput.shape)[K]>>> };
export const productPatch = z.object({ ...patchShape, video: productInput.shape.video.nullable() });
export type ProductPatch = z.infer<typeof productPatch>;

export const categoryInput = z.object({
  name: z.string().trim().min(2).max(60),
  codePrefix: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}$/),
  parentId: objectId.optional(),
  image: imageInput.optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof categoryInput>;

export const productListQuery = z.object({
  category: z.string().optional(), // slug
  q: z.string().trim().optional(),
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  antiTarnish: z.enum(['true', 'false']).optional(),
  sort: z.enum(['new', 'price_asc', 'price_desc', 'popular']).default('new'),
  page: z.coerce.number().int().min(1).default(1),
});
export type ProductListQuery = z.infer<typeof productListQuery>;

export const categoryPatch = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  image: imageInput.nullable().optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});
export type CategoryPatch = z.infer<typeof categoryPatch>;

export const adminProductQuery = z.object({
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
});
