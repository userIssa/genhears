import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = 'superadmin' | 'admin' | 'business_head' | 'branch_manager';

export interface IUser extends Document {
  username: string;
  password: string;       // bcrypt hashed
  name: string;
  role: UserRole;
  business?: string;      // slug — required for business_head + branch_manager
  location?: string;      // slug — required for branch_manager
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    name:     { type: String, required: true, trim: true },
    role:     { type: String, enum: ['superadmin', 'admin', 'business_head', 'branch_manager'], required: true },
    business: { type: String, lowercase: true, trim: true },
    location: { type: String, lowercase: true, trim: true },
    active:   { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.index({ username: 1 });
UserSchema.index({ role: 1 });
UserSchema.index({ business: 1 });

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;
