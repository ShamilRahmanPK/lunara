import mongoose, { Schema, model, models, type Types } from 'mongoose';

export const AUDIT_ENTITIES = ['product', 'order', 'category', 'settings', 'banner'] as const;
export type AuditEntity = (typeof AUDIT_ENTITIES)[number];

export type AuditLogDoc = {
  adminId?: Types.ObjectId;
  action: string;
  entity: AuditEntity;
  entityId: Types.ObjectId;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  at: Date;
};

const auditLogSchema = new Schema<AuditLogDoc>(
  {
    // optional: system/webhook-driven changes in phase 2 have no admin
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin' },
    action: { type: String, required: true },
    entity: { type: String, enum: AUDIT_ENTITIES, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
    at: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true },
);
auditLogSchema.index({ entity: 1, entityId: 1, at: -1 });
auditLogSchema.index({ adminId: 1, at: -1 });

export const AuditLog =
  (models.AuditLog as mongoose.Model<AuditLogDoc>) || model<AuditLogDoc>('AuditLog', auditLogSchema);
