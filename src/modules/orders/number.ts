import type { ClientSession } from 'mongoose';
import { nextSeq } from '@/lib/counters';

/** 'LUN-10001', 'LUN-10002', ... (counter 'order' starts at 10000). */
export async function nextOrderNumber(session?: ClientSession): Promise<string> {
  return `LUN-${await nextSeq('order', 10000, session)}`;
}
