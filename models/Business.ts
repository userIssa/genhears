import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBusiness extends Document {
  slug: string;
  name: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BusinessSchema = new Schema<IBusiness>(
  {
    slug:   { type: String, required: true, unique: true, lowercase: true, trim: true },
    name:   { type: String, required: true, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Business: Model<IBusiness> =
  mongoose.models.Business || mongoose.model<IBusiness>('Business', BusinessSchema);

export default Business;
