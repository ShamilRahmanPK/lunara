import { describe, expect, it } from 'vitest';
import { normalizeInstagram } from './instagram';

describe('normalizeInstagram', () => {
  it.each([
    ['@lunara_jewels', 'https://www.instagram.com/lunara_jewels'],
    ['lunara.jewels', 'https://www.instagram.com/lunara.jewels'],
    ['instagram.com/lunara', 'https://www.instagram.com/lunara'],
    ['www.instagram.com/lunara/?hl=en', 'https://www.instagram.com/lunara'],
    ['  https://www.instagram.com/lunara/  ', 'https://www.instagram.com/lunara/'],
    ['', ''],
  ])('turns %j into %j', (input, out) => expect(normalizeInstagram(input)).toBe(out));

  it.each(['https://evil.example/lunara', 'not a link at all', 'https://instagram.com.evil.example/x', 'a'.repeat(40)])('rejects %j', (input) =>
    expect(normalizeInstagram(input)).toBeNull(),
  );
});
