import { describe, expect, it } from 'vitest';
import { istRange, timeAgo, todayIST } from './time';

describe('IST helpers', () => {
  it('treats late-evening UTC as the next day in India', () => {
    expect(todayIST(new Date('2026-03-01T20:00:00Z'))).toBe('2026-03-02');
  });
  it('builds inclusive India-day bounds', () => {
    const r = istRange('2026-03-01', '2026-03-03');
    expect(r.from.toISOString()).toBe('2026-02-28T18:30:00.000Z');
    expect(r.to.toISOString()).toBe('2026-03-03T18:29:59.999Z');
    expect(r.days).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
  });
  it('defaults to the last 30 days and ignores bad input', () => {
    expect(istRange(undefined, '2026-03-30').days).toHaveLength(30);
    expect(istRange('nope', '2026-03-05').days).toHaveLength(30);
  });
  it('describes age in plain words', () => {
    const now = Date.parse('2026-03-10T12:00:00Z');
    expect(timeAgo('2026-03-10T11:59:40Z', now)).toBe('just now');
    expect(timeAgo('2026-03-10T11:30:00Z', now)).toBe('30 min ago');
    expect(timeAgo('2026-03-10T07:00:00Z', now)).toBe('5 h ago');
    expect(timeAgo('2026-03-07T12:00:00Z', now)).toBe('3 days ago');
  });
});
