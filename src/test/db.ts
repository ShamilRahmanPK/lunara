import mongoose from 'mongoose';
import { connectDb } from '@/lib/db';
import { syncAllIndexes } from '@/lib/models';
import { Category } from '@/modules/catalog/model';
import { Settings } from '@/modules/cms/settings.model';

export const hasDb = Boolean(process.env.MONGODB_URI);

export const owner = { adminId: new mongoose.Types.ObjectId(), role: 'owner' as const };
export const staff = { adminId: new mongoose.Types.ObjectId(), role: 'staff' as const };

export async function resetDb() {
  await connectDb();
  if (mongoose.connection.name !== 'lunara_test') throw new Error('Refusing to reset non-test DB');
  await mongoose.connection.dropDatabase();
  await syncAllIndexes();
  await Category.create({ name: 'Earrings', slug: 'earrings', codePrefix: 'E' });
  await Settings.create({ whatsappNumber: '+919876543210', shippingFee: 6000, freeShippingAbove: 100000 });
}

export async function closeDb() {
  await mongoose.disconnect();
}
