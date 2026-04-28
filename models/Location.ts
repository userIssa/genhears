import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILocation extends Document {
  business: 'qsr' | 'ic' | 'hotel' | 'icb' | 'cinema';
  slug: string;
  name: string;
  active: boolean;
}

const LocationSchema = new Schema<ILocation>(
  {
    business: { type: String, enum: ['qsr', 'ic', 'hotel', 'icb', 'cinema'], required: true },
    slug:     { type: String, required: true, lowercase: true, trim: true },
    name:     { type: String, required: true, trim: true },
    active:   { type: Boolean, default: true },
  },
  { timestamps: true }
);

LocationSchema.index({ business: 1, slug: 1 }, { unique: true });

const Location: Model<ILocation> =
  mongoose.models.Location || mongoose.model<ILocation>('Location', LocationSchema);

export default Location;
