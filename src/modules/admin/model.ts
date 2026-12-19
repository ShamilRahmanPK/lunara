import mongoose, { Schema, model, models } from 'mongoose';

export type AdminDoc = {
  name: string;
  email: string;
  passwordHash: string;
  role: 'owner' | 'staff';
  lastLoginAt?: Date;
  isActive: boolean;
  tokenVersion: number; // raised to end every login of this admin at once
  passwordChangedAt?: Date;
};

const adminSchema = new Schema<AdminDoc>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['owner', 'staff'], required: true, default: 'staff' },
    lastLoginAt: Date,
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    passwordChangedAt: Date,
  },
  { timestamps: true },
);

export const Admin = (models.Admin as mongoose.Model<AdminDoc>) || model<AdminDoc>('Admin', adminSchema);
