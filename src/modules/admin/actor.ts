import type { Types } from 'mongoose';
import { AppError } from '@/lib/errors';

/** The authenticated admin, resolved from the session by the route handler. */
export type Actor = { adminId: Types.ObjectId | string; role: 'owner' | 'staff' };

/** Every admin service function calls this first (defence in depth behind middleware). */
export function assertActor(actor: Actor | null | undefined): asserts actor is Actor {
  if (!actor?.adminId || (actor.role !== 'owner' && actor.role !== 'staff')) {
    throw new AppError('UNAUTHORIZED', 'Admin login required');
  }
}
