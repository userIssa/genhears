import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IComplaint extends Document {
  business: 'qsr' | 'ic' | 'hotel' | 'icb' | 'cinema';
  location: string;
  category: 'product_quality' | 'inventory' | 'variance' | 'packaging' | 'delivery_delay' | 'staff_conduct' | 'facility' | 'others';
  description: string;
  type: 'feedback' | 'complaint';
  status: 'open' | 'in_review' | 'resolved';
  severity: 'low' | 'medium' | 'high' | null;
  name?: string;
  contact?: string;
  imageUrl?: string;
  internalNotes?: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

const ComplaintSchema = new Schema<IComplaint>(
  {
    business: { type: String, enum: ['qsr', 'ic', 'hotel', 'icb', 'cinema'], required: true },
    location: { type: String, required: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: ['product_quality', 'inventory', 'variance', 'packaging', 'delivery_delay', 'staff_conduct', 'facility', 'others'],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    type:     { type: String, enum: ['feedback', 'complaint'], default: 'complaint' },
    status:   { type: String, enum: ['open', 'in_review', 'resolved'], default: 'open' },
    severity: { type: String, enum: ['low', 'medium', 'high', null], default: null },
    name:     { type: String, trim: true },
    contact:  { type: String, trim: true },
    imageUrl: { type: String },
    internalNotes: { type: String, trim: true },
    resolvedAt:    { type: Date },
  },
  { timestamps: true }
);

ComplaintSchema.index({ business: 1 });
ComplaintSchema.index({ location: 1 });
ComplaintSchema.index({ category: 1 });
ComplaintSchema.index({ status: 1 });
ComplaintSchema.index({ createdAt: -1 });
ComplaintSchema.index({ business: 1, location: 1 });
ComplaintSchema.index({ business: 1, status: 1 });

const Complaint: Model<IComplaint> =
  mongoose.models.Complaint || mongoose.model<IComplaint>('Complaint', ComplaintSchema);

export default Complaint;
