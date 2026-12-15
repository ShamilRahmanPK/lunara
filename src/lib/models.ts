import mongoose from 'mongoose';
import '@/modules/admin/model';
import '@/modules/admin/audit.model';
import '@/modules/catalog/model';
import '@/modules/orders/model';
import '@/modules/whatsapp/clicks.model';
import '@/modules/cms/banner.model';
import '@/modules/cms/settings.model';
import './counters';
import './rate-limit';

/** Make sure every collection and index (incl. unique + sparse) exists. */
export async function syncAllIndexes(): Promise<void> {
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}
