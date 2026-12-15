/**
 * Restore a backup made by `pnpm backup`. DESTRUCTIVE: each collection in the file replaces what is in the database.
 *   pnpm backup:restore backups/lunara-2026-12-15-0300.json.gz --yes
 * Without --yes it only shows what it would do.
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import mongoose from 'mongoose';

async function main() {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--'));
  if (!file) throw new Error('Give the backup file: pnpm backup:restore <file> --yes');
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const { EJSON } = mongoose.mongo.BSON;
  const data = EJSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as { app: string; database: string; createdAt: string; collections: Record<string, Record<string, unknown>[]> };
  if (data.app !== 'lunara') throw new Error('This is not a Lunara backup file');

  await mongoose.connect(uri);
  const db = mongoose.connection.db!;
  console.log(`Backup from ${data.createdAt} (database "${data.database}") -> restoring into "${db.databaseName}"`);
  for (const [name, docs] of Object.entries(data.collections)) console.log(`  ${name}: ${docs.length} documents`);
  if (!process.argv.includes('--yes')) {
    console.log('\nNothing changed. Add --yes to replace the current data with this backup.');
    return mongoose.disconnect();
  }
  for (const [name, docs] of Object.entries(data.collections)) {
    await db.collection(name).deleteMany({});
    if (docs.length) await db.collection(name).insertMany(docs);
  }
  console.log('Restore finished. Run `pnpm seed` if you also need indexes re-created.');
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error('Restore failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
