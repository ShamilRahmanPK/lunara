import type { ClientSession, Types } from 'mongoose';
import { AuditLog, type AuditEntity } from './audit.model';

export async function writeAudit(
  entry: {
    adminId?: Types.ObjectId | string;
    action: string;
    entity: AuditEntity;
    entityId: Types.ObjectId | string;
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  },
  session?: ClientSession,
): Promise<void> {
  await AuditLog.create([{ ...entry, at: new Date() }], { session });
}
