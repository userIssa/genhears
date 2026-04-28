import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IFeedback extends Document {
  business: 'qsr' | 'cinema' | 'hotel';
  location: string;
  responses: Record<string, number | boolean | string | null>;
  name?: string;
  contact?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    business: { type: String, enum: ['qsr', 'cinema', 'hotel'], required: true },
    location: { type: String, required: true, lowercase: true, trim: true },
    responses: { type: Schema.Types.Mixed, required: true },
    name:      { type: String, trim: true },
    contact:   { type: String, trim: true },
  },
  { timestamps: true }
);

FeedbackSchema.index({ business: 1 });
FeedbackSchema.index({ location: 1 });
FeedbackSchema.index({ createdAt: -1 });
FeedbackSchema.index({ business: 1, location: 1 });

const Feedback: Model<IFeedback> =
  mongoose.models.Feedback || mongoose.model<IFeedback>('Feedback', FeedbackSchema);

export default Feedback;
