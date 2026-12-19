import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import bcrypt from 'bcryptjs';
import { connectDb } from '../src/lib/db';
import { getEnv } from '../src/lib/env';
import { normalizePhone } from '../src/lib/phone';
import { Counter } from '../src/lib/counters';
import { Category } from '../src/modules/catalog/model';
import { Admin } from '../src/modules/admin/model';
import { Settings } from '../src/modules/cms/settings.model';
import { syncAllIndexes } from '../src/lib/models';

const CATEGORIES = [
  { name: 'Earrings', slug: 'earrings', codePrefix: 'E' },
  { name: 'Chains', slug: 'chains', codePrefix: 'C' },
  { name: 'Bangles', slug: 'bangles', codePrefix: 'B' },
  { name: 'Rings', slug: 'rings', codePrefix: 'R' },
  { name: 'Anklets', slug: 'anklets', codePrefix: 'A' },
  { name: 'Sets', slug: 'sets', codePrefix: 'S' },
];

async function main() {
  const env = getEnv();
  const mongoose = await connectDb();
  console.log(`Seeding database: ${mongoose.connection.name}`); // the name only, never the connection string

  // Categories + product counters (never overwrite existing values)
  for (const [i, c] of CATEGORIES.entries()) {
    await Category.updateOne(
      { slug: c.slug },
      { $setOnInsert: { ...c, sortOrder: i, isActive: true } },
      { upsert: true },
    );
    await Counter.updateOne(
      { name: `product:${c.codePrefix}` },
      { $setOnInsert: { seq: 100 } },
      { upsert: true },
    );
  }
  await Counter.updateOne({ name: 'order' }, { $setOnInsert: { seq: 10000 } }, { upsert: true });

  // Settings: single document, owner edits it later in admin, so only insert when missing.
  const waNumber = normalizePhone(process.env.SEED_WHATSAPP_NUMBER ?? '') ?? '+910000000000';
  if (waNumber === '+910000000000') {
    console.warn('SEED_WHATSAPP_NUMBER not set/valid: using a placeholder. Change it in admin settings.');
  }
  if ((await Settings.countDocuments()) === 0) {
    await Settings.create({
      storeName: 'Lunara',
      whatsappNumber: waNumber,
      shippingFee: 0, // owner decides (HANDOVER §12)
      lowStockThreshold: 2,
    });
  }

  // Owner admin
  if (env.SEED_OWNER_EMAIL && env.SEED_OWNER_PASSWORD) {
    const email = env.SEED_OWNER_EMAIL.toLowerCase();
    if (!(await Admin.exists({ email }))) {
      await Admin.create({
        name: 'Owner',
        email,
        passwordHash: await bcrypt.hash(env.SEED_OWNER_PASSWORD, 12),
        role: 'owner',
      });
      console.log(`Created owner admin ${email}`);
    } else {
      console.log(`Owner admin ${email} already exists`);
    }
  } else {
    console.warn('SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD not set: skipped owner admin.');
  }

  // Make sure indexes (incl. unique/sparse) exist
  await syncAllIndexes();

  console.log('Seed complete.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
