import { Schema, model, HydratedDocument } from 'mongoose';

export interface FeatureFlagAttrs {
  key: string; // e.g., 'sandbox', 'maintenance', 'dashboard_v2'
  enabled: boolean;
  description?: string;
}

export type FeatureFlagDocument = HydratedDocument<FeatureFlagAttrs>;

const featureFlagSchema = new Schema<FeatureFlagAttrs>({
  key: { type: String, required: true, unique: true, index: true },
  enabled: { type: Boolean, default: false },
  description: { type: String },
}, { timestamps: true });

export const FeatureFlagModel = model<FeatureFlagAttrs>('FeatureFlag', featureFlagSchema);
