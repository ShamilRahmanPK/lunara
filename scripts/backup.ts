/**
 * Database backup: writes every collection to one compressed file, then removes old backups.
 *   pnpm backup                 -> backups/lunara-2026-12-15-0300.json.gz
 *   pnpm backup -- --keep 30    -> keep the newest 30 files (default 14)
 *   pnpm backup -- --dir /path  -> write somewhere else
 * Uses MONGODB_URI from .env.local (or the environment). No extra tools needed.
 * Restore with: pnpm backup:restore <file>   (see scripts/restore.ts)
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import { mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import mongoose from 'mongoose';

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1]! : fallback;
};

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const dir = resolve(arg('dir', 'backups'));
  const keep = Math.max(1, Number(arg('keep', '14')) || 14);

  await mongoose.connect(uri);
  const db = mongoose.connection.db!;
  const { EJSON } = mongoose.mongo.BSON;

  const collections: Record<string, unknown[]> = {};
  let docs = 0;
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (name.startsWith('system.') || name === 'ratelimits') continue; // temporary data, not worth keeping
    collections[name] = await db.collection(name).find({}).toArray();
    docs += collections[name]!.length;
  }

  const now = new Date();
  const stamp = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(now)
    .replace(', ', '-')
    .replace(':', '');
  const payload = { app: 'lunara', database: db.databaseName, createdAt: now.toISOString(), collections };
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `lunara-${stamp}.json.gz`);
  writeFileSync(file, gzipSync(EJSON.stringify(payload, { relaxed: false })));
  console.log(`Backed up ${Object.keys(collections).length} collections, ${docs} documents -> ${file} (${(statSync(file).size / 1024).toFixed(0)} KB)`);

  const old = readdirSync(dir).filter((f) => /^lunara-.*\.json\.gz$/.test(f)).sort().reverse().slice(keep);
  for (const f of old) unlinkSync(join(dir, f));
  if (old.length) console.log(`Removed ${old.length} older backup(s), kept the newest ${keep}.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error('Backup failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
