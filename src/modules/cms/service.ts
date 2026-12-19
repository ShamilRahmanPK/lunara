import type { ClientSession } from 'mongoose';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { Settings, type SettingsDoc } from './settings.model';

export async function getSettings(session?: ClientSession): Promise<SettingsDoc> {
  await connectDb();
  const doc = await Settings.findOne().session(session ?? null).lean();
  if (!doc) throw new AppError('NOT_FOUND', 'Store settings not found. Run `pnpm seed`.');
  return doc;
}

/* ---------------- Admin: settings ---------------- */
import { z } from 'zod';
import { normalizeInstagram } from '@/lib/instagram';
import { normalizePhone } from '@/lib/phone';
import { type Actor, assertActor } from '../admin/actor';
import { writeAudit } from '../admin/audit.service';
import { imageInput } from '../catalog/schemas';

const paise = z.number().int().min(0);
export const settingsPatch = z
  .object({
    storeName: z.string().trim().min(1),
    whatsappNumber: z.string().transform((s, ctx) => {
      const p = normalizePhone(s);
      if (!p) ctx.addIssue({ code: 'custom', message: 'Invalid WhatsApp number' });
      return p ?? '';
    }),
    whatsappMessageTemplate: z.string().min(1),
    trackingMessageTemplate: z.string().min(1),
    trackingLink: z.string().url(),
    upiId: z.string().trim(),
    upiQrImage: imageInput.nullable(),
    shippingFee: paise,
    freeShippingAbove: paise.nullable(),
    contact: z.object({
      email: z.string().trim().optional(),
      phone: z.string().trim().optional(),
      address: z.string().trim().optional(),
      instagram: z
        .string()
        .transform((v, ctx) => {
          const link = normalizeInstagram(v);
          if (link === null) ctx.addIssue({ code: 'custom', message: 'Enter your Instagram username (like @lunara) or its link' });
          return link ?? '';
        })
        .optional(),
    }),
    lowStockThreshold: z.number().int().min(0),
    deliveryEstimate: z.string().trim().min(1).max(100),
    returnsPolicy: z.string().trim().min(1).max(4000),
  })
  .partial();

export async function updateSettings(raw: unknown, actor: Actor) {
  assertActor(actor);
  const { freeShippingAbove, ...patch } = settingsPatch.parse(raw);
  await connectDb();
  const doc = await Settings.findOne();
  if (!doc) throw new AppError('NOT_FOUND', 'Store settings not found. Run `pnpm seed`.');
  const before = doc.toObject();
  doc.set(patch);
  if (freeShippingAbove !== undefined) doc.freeShippingAbove = freeShippingAbove ?? undefined;
  await doc.save();
  await writeAudit({ adminId: actor.adminId, action: 'settings.update', entity: 'settings', entityId: doc._id, before, after: doc.toObject() });
  return doc.toObject();
}

/* ---------------- Admin: banners ---------------- */
import { Banner } from './banner.model';
import { objectId } from '../catalog/schemas';

const bannerLink = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || v.startsWith('/') || v.startsWith('https://'), 'Link must start with / or https://');

export const bannerInput = z.object({
  image: imageInput,
  mobileImage: imageInput.optional(),
  link: bannerLink.optional(),
  position: z.enum(['home_hero', 'home_strip']),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().default(true),
});
export const bannerPatch = z.object({
  image: imageInput.optional(),
  mobileImage: imageInput.nullable().optional(),
  link: bannerLink.optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});

export async function listBannersAdmin(actor: Actor) {
  assertActor(actor);
  await connectDb();
  return Banner.find().sort({ position: 1, sortOrder: 1, createdAt: 1 }).lean();
}

export async function createBanner(raw: unknown, actor: Actor) {
  assertActor(actor);
  const input = bannerInput.parse(raw);
  await connectDb();
  const last = await Banner.findOne({ position: input.position }).sort({ sortOrder: -1 }).lean();
  const banner = await Banner.create({ ...input, link: input.link || undefined, sortOrder: input.sortOrder ?? (last ? last.sortOrder + 1 : 0) });
  await writeAudit({ adminId: actor.adminId, action: 'banner.create', entity: 'banner', entityId: banner._id, after: JSON.parse(JSON.stringify(banner.toObject())) });
  return banner.toObject();
}

export async function updateBanner(id: string, raw: unknown, actor: Actor) {
  assertActor(actor);
  const { mobileImage, link, ...patch } = bannerPatch.parse(raw);
  await connectDb();
  const banner = await Banner.findById(objectId.parse(id));
  if (!banner) throw new AppError('NOT_FOUND', 'Banner not found');
  const before = JSON.parse(JSON.stringify(banner.toObject()));
  banner.set(patch);
  if (mobileImage === null) banner.mobileImage = undefined;
  else if (mobileImage) banner.mobileImage = mobileImage;
  if (link !== undefined) banner.link = link || undefined;
  await banner.save();
  await writeAudit({ adminId: actor.adminId, action: 'banner.update', entity: 'banner', entityId: banner._id, before, after: JSON.parse(JSON.stringify(banner.toObject())) });
  return banner.toObject();
}

export async function deleteBanner(id: string, actor: Actor) {
  assertActor(actor);
  await connectDb();
  const banner = await Banner.findByIdAndDelete(objectId.parse(id));
  if (!banner) throw new AppError('NOT_FOUND', 'Banner not found');
  await writeAudit({ adminId: actor.adminId, action: 'banner.delete', entity: 'banner', entityId: banner._id, before: JSON.parse(JSON.stringify(banner.toObject())) });
  return { ok: true };
}

export async function listActiveBanners(position: 'home_hero' | 'home_strip') {
  await connectDb();
  return Banner.find({ position, isActive: true }).sort({ sortOrder: 1 }).lean();
}
