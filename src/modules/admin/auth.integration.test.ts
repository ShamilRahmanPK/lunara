import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, hasDb, resetDb } from '@/test/db';
import { changePassword, logoutEverywhere, resolveActor, verifyLogin } from './auth';
import { Admin } from './model';

const d = hasDb ? describe : describe.skip;

d('admin sessions (integration)', () => {
  let id: string;
  beforeAll(async () => {
    await resetDb();
    const a = await Admin.create({ name: 'Owner', email: 'owner@example.com', passwordHash: await bcrypt.hash('old-password-123', 4), role: 'owner' });
    id = String(a._id);
  });
  afterAll(closeDb);

  it('accepts a login made with the current version and reads the role from the database', async () => {
    const login = await verifyLogin({ email: 'owner@example.com', password: 'old-password-123' });
    expect(await resolveActor({ sub: login.id, v: login.tokenVersion })).toEqual({ adminId: id, role: 'owner' });
    await Admin.updateOne({ _id: id }, { role: 'staff' });
    expect(await resolveActor({ sub: id, v: 0 })).toEqual({ adminId: id, role: 'staff' });
    await Admin.updateOne({ _id: id }, { role: 'owner' });
  });

  it('changing the password ends other logins, needs the right current password, and the new one works', async () => {
    await expect(changePassword(id, { currentPassword: 'wrong', newPassword: 'brand-new-password' })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(changePassword(id, { currentPassword: 'old-password-123', newPassword: 'short' })).rejects.toThrow(/at least 10/);
    await expect(changePassword(id, { currentPassword: 'old-password-123', newPassword: 'old-password-123' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const { tokenVersion } = await changePassword(id, { currentPassword: 'old-password-123', newPassword: 'brand-new-password' });
    expect(tokenVersion).toBe(1);
    expect(await resolveActor({ sub: id, v: 0 })).toBeNull(); // the old phone
    expect(await resolveActor({ sub: id, v: 1 })).not.toBeNull(); // this device after re-issue
    await expect(verifyLogin({ email: 'owner@example.com', password: 'old-password-123' })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect((await verifyLogin({ email: 'owner@example.com', password: 'brand-new-password' })).tokenVersion).toBe(1);
  });

  it('log out everywhere ends every login, including the current one', async () => {
    await logoutEverywhere(id);
    expect(await resolveActor({ sub: id, v: 1 })).toBeNull();
    expect(await resolveActor({ sub: id, v: 2 })).not.toBeNull();
  });

  it('a switched-off admin cannot log in and existing logins stop working', async () => {
    await Admin.updateOne({ _id: id }, { isActive: false });
    expect(await resolveActor({ sub: id, v: 2 })).toBeNull();
    await expect(verifyLogin({ email: 'owner@example.com', password: 'brand-new-password' })).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('ignores a token whose subject is not a valid id, and old admins without the new fields', async () => {
    expect(await resolveActor({ sub: 'not-an-id', v: 0 })).toBeNull();
    const raw = await Admin.collection.insertOne({ name: 'Old', email: 'old@example.com', passwordHash: 'x', role: 'staff' });
    expect(await resolveActor({ sub: String(raw.insertedId), v: 0 })).toEqual({ adminId: String(raw.insertedId), role: 'staff' });
  });
});
