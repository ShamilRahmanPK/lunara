import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import type { Claims } from '@/lib/session-core';
import type { Actor } from './actor';
import { Admin } from './model';

export const loginInput = z.object({ email: z.string().trim().toLowerCase().pipe(z.string().email()), password: z.string().min(1) });

// compared against when the email is unknown, so timing doesn't reveal which emails exist
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5q1sQ1u3Z5mQv0pVQw0Qd3o1vZxXk8e';

export async function verifyLogin(raw: unknown) {
  const { email, password } = loginInput.parse(raw);
  await connectDb();
  const admin = await Admin.findOne({ email });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok || admin.isActive === false) throw new AppError('UNAUTHORIZED', 'Wrong email or password');
  admin.lastLoginAt = new Date();
  await admin.save();
  return { id: String(admin._id), name: admin.name, role: admin.role, tokenVersion: admin.tokenVersion ?? 0 };
}

/**
 * Turns a valid login token into an actor, checking the database every time:
 * the admin must still exist, be active, and the token must be from the current tokenVersion.
 * The role is read from the database, so a demoted admin loses access straight away.
 */
export async function resolveActor(claims: Pick<Claims, 'sub' | 'v'>): Promise<Actor | null> {
  if (!/^[0-9a-f]{24}$/i.test(claims.sub)) return null;
  await connectDb();
  const admin = await Admin.findById(claims.sub).select('role isActive tokenVersion').lean();
  if (!admin || admin.isActive === false || (admin.tokenVersion ?? 0) !== claims.v) return null;
  return { adminId: String(admin._id), role: admin.role };
}

export const passwordInput = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(10, 'The new password must be at least 10 characters').max(100),
});

/** Changes the password and ends every other login. Returns the new tokenVersion so this device can stay logged in. */
export async function changePassword(adminId: string, raw: unknown): Promise<{ tokenVersion: number }> {
  const { currentPassword, newPassword } = passwordInput.parse(raw);
  await connectDb();
  const admin = await Admin.findById(adminId);
  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) throw new AppError('UNAUTHORIZED', 'Your current password is not right');
  if (await bcrypt.compare(newPassword, admin.passwordHash)) throw new AppError('VALIDATION_ERROR', 'Choose a different password from the current one');
  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  admin.passwordChangedAt = new Date();
  admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
  await admin.save();
  return { tokenVersion: admin.tokenVersion };
}

/** Ends every login of this admin, on every device, including this one. */
export async function logoutEverywhere(adminId: string): Promise<void> {
  await connectDb();
  await Admin.updateOne({ _id: adminId }, { $inc: { tokenVersion: 1 } });
}
