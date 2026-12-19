import { describe, expect, it } from 'vitest';
import { sizeGuideFor } from './size-guides';

describe('size guides', () => {
  it('exists for bangles, rings, anklets and chains only', () => {
    for (const slug of ['bangles', 'rings', 'anklets', 'chains']) expect(sizeGuideFor(slug)).not.toBeNull();
    expect(sizeGuideFor('earrings')).toBeNull();
    expect(sizeGuideFor(undefined)).toBeNull();
  });
  it('every table row has one cell per column and every method has steps', () => {
    for (const slug of ['bangles', 'rings', 'anklets', 'chains']) {
      const g = sizeGuideFor(slug)!;
      for (const t of g.tables) for (const r of t.rows) expect(r).toHaveLength(t.columns.length);
      for (const m of g.methods) expect(m.steps.length).toBeGreaterThan(0);
    }
  });
});
