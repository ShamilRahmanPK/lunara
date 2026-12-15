import mongoose, { Schema } from 'mongoose';
import { connectDb } from './db';

/**
 * Rate limiter kept in MongoDB, so it holds across Vercel servers and restarts.
 * One document per key; a TTL index deletes it when its window ends.
 */
type RateDoc = { _id: string; count: number; expiresAt: Date };

const schema = new Schema<RateDoc>({ _id: String, count: { type: Number, default: 0 }, expiresAt: { type: Date, required: true } }, { versionKey: false });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RateLimit: mongoose.Model<RateDoc> = mongoose.models.RateLimit ?? mongoose.model<RateDoc>('RateLimit', schema);

/** Count one hit. Returns the count inside the current window (starts a new window if the old one ended). */
export async function recordHit(key: string, windowMs: number): Promise<number> {
  await connectDb();
  await RateLimit.deleteOne({ _id: key, expiresAt: { $lte: new Date() } }); // the TTL sweep runs only about once a minute
  for (let attempt = 0; ; attempt++) {
    try {
      const doc = await RateLimit.findOneAndUpdate(
        { _id: key },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + windowMs) } },
        { upsert: true, returnDocument: 'after' },
      );
      return doc!.count;
    } catch (e) {
      if ((e as { code?: number }).code === 11000 && attempt < 2) continue; // two first hits raced to create it
      throw e;
    }
  }
}

/** True once `limit` hits have been recorded in the current window. Does not count a hit. */
export async function isLimited(key: string, limit: number): Promise<boolean> {
  await connectDb();
  const doc = await RateLimit.findOne({ _id: key, expiresAt: { $gt: new Date() } }).lean();
  return (doc?.count ?? 0) >= limit;
}

export async function clearLimit(key: string): Promise<void> {
  await connectDb();
  await RateLimit.deleteOne({ _id: key });
}

/** Count a hit and say whether it is allowed (the first `limit` hits in a window are). */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  return (await recordHit(key, windowMs)) <= limit;
}
