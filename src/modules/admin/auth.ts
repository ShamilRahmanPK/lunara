import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { Admin } from './model';

export const loginInput = z.object({ email: z.string().trim().toLowerCase().pipe(z.string().email()), password: z.string().min(1) });

// compared against when the email is unknown, so timing doesn't reveal which emails exist
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5q1sQ1u3Z5mQv0pVQw0Qd3o1vZxXk8e';

export async function verifyLogin(raw: unknown) {
  const { email, password } = loginInput.parse(raw);
  await connectDb();
  const admin = await Admin.findOne({ email });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) throw new AppError('UNAUTHORIZED', 'Wrong email or password');
  admin.lastLoginAt = new Date();
  await admin.save();
  return { id: String(admin._id), name: admin.name, role: admin.role };
}
