import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });

// Integration tests NEVER touch the real database: force the DB name to lunara_test.
if (process.env.MONGODB_URI) {
  const u = new URL(process.env.MONGODB_URI);
  u.pathname = '/lunara_test';
  process.env.MONGODB_URI = u.toString();
}
