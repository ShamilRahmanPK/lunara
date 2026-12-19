import { SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { ABSOLUTE_SECONDS, IDLE_SECONDS, shouldRenew, signSession, verifySession } from './session-core';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
});

const forge = (claims: Record<string, unknown>, exp: string | number = '1h') =>
  new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setSubject('64b7f0c2a1b2c3d4e5f60718').setIssuedAt().setExpirationTime(exp).sign(new TextEncoder().encode(process.env.JWT_SECRET!));

describe('session tokens', () => {
  it('signs and verifies, carrying role, version and login time', async () => {
    const c = await verifySession(await signSession({ sub: 'abc', role: 'owner', v: 3 }));
    expect(c).toMatchObject({ sub: 'abc', role: 'owner', v: 3 });
    expect(Math.abs(c!.lat - Date.now() / 1000)).toBeLessThan(5);
  });
  it('rejects garbage, a wrong signature and a missing token', async () => {
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession('nope')).toBeNull();
    const other = await new SignJWT({ role: 'owner', v: 0, lat: Date.now() / 1000 }).setProtectedHeader({ alg: 'HS256' }).setSubject('x').setExpirationTime('1h').sign(new TextEncoder().encode('another-secret-that-is-also-32-chars-long!!'));
    expect(await verifySession(other)).toBeNull();
  });
  it('rejects a login older than 7 days from the password, even if the token itself is fresh', async () => {
    const old = Math.floor(Date.now() / 1000) - ABSOLUTE_SECONDS - 60;
    expect(await verifySession(await forge({ role: 'owner', v: 0, lat: old }))).toBeNull();
    expect(await verifySession(await forge({ role: 'owner', v: 0, lat: old + 3600 }))).not.toBeNull();
  });
  it('treats an old token without a login time as expired', async () => {
    expect(await verifySession(await forge({ role: 'owner' }))).toBeNull();
  });
  it('renews only when the token is more than an hour old', async () => {
    const fresh = (await verifySession(await signSession({ sub: 'a', role: 'staff', v: 0 })))!;
    expect(shouldRenew(fresh)).toBe(false);
    expect(shouldRenew({ ...fresh, iat: fresh.iat - 3601 })).toBe(true);
    expect(IDLE_SECONDS).toBe(86400);
  });
});
