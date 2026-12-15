import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, hasDb, resetDb } from '@/test/db';
import { clearLimit, isLimited, rateLimit, recordHit, RateLimit } from './rate-limit';

const d = hasDb ? describe : describe.skip;

d('rate limiter (integration)', () => {
  beforeAll(resetDb);
  afterAll(closeDb);

  it('allows the first N hits in a window, then blocks', async () => {
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await rateLimit('t:a', 3, 60_000));
    expect(results).toEqual([true, true, true, false]);
  });
  it('keeps keys separate', async () => {
    expect(await rateLimit('t:other', 3, 60_000)).toBe(true);
  });
  it('isLimited does not count a hit, and clearLimit resets it', async () => {
    await recordHit('t:login', 60_000);
    await recordHit('t:login', 60_000);
    expect(await isLimited('t:login', 3)).toBe(false);
    expect(await isLimited('t:login', 3)).toBe(false);
    await recordHit('t:login', 60_000);
    expect(await isLimited('t:login', 3)).toBe(true);
    await clearLimit('t:login');
    expect(await isLimited('t:login', 3)).toBe(false);
  });
  it('starts a fresh window once the old one has ended', async () => {
    await recordHit('t:old', 60_000);
    await RateLimit.updateOne({ _id: 't:old' }, { expiresAt: new Date(Date.now() - 1000), count: 99 });
    expect(await isLimited('t:old', 3)).toBe(false);
    expect(await recordHit('t:old', 60_000)).toBe(1);
  });
  it('counts simultaneous first hits without losing any', async () => {
    const counts = await Promise.all(Array.from({ length: 10 }, () => recordHit('t:race', 60_000)));
    expect([...counts].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
