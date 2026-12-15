import type { ClientSession } from 'mongoose';
import { nextSeq } from '@/lib/counters';

/** 'LN-' + category prefix + counter, e.g. LN-E101. Generated once, never changed. */
export async function generateProductCode(
  codePrefix: string,
  session?: ClientSession,
): Promise<string> {
  const n = await nextSeq(`product:${codePrefix}`, 100, session);
  return `LN-${codePrefix}${n}`;
}
