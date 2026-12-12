import { Schema, model, HydratedDocument, Types } from 'mongoose';

export type RoutingStrategy =
  | 'priority'
  | 'weighted'
  | 'round_robin'
  | 'least_response_time'
  | 'least_loaded'
  | 'failover';

export type RoutingConditionType =
  | 'merchant'
  | 'currency'
  | 'amount_min'
  | 'amount_max'
  | 'country'
  | 'time_from'
  | 'time_to'
  | 'method';

export interface RoutingCondition {
  type: RoutingConditionType;
  value: string;
}

export interface RoutingRuleAttrs {
  name: string;
  strategy: RoutingStrategy;
  enabled: boolean;
  priority: number;
  gatewayIds: string[];
  backupGatewayId?: string;
  conditions: RoutingCondition[];
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  deletedAt?: Date;
}

export type RoutingRuleDocument = HydratedDocument<RoutingRuleAttrs>;

const conditionSchema = new Schema<RoutingCondition>({
  type: {
    type: String,
    enum: ['merchant', 'currency', 'amount_min', 'amount_max', 'country', 'time_from', 'time_to', 'method'],
    required: true,
  },
  value: { type: String, required: true },
}, { _id: false });

const routingRuleSchema = new Schema<RoutingRuleAttrs>({
  name: { type: String, required: true, index: true },
  strategy: {
    type: String,
    enum: ['priority', 'weighted', 'round_robin', 'least_response_time', 'least_loaded', 'failover'],
    default: 'priority',
  },
  enabled: { type: Boolean, default: true },
  priority: { type: Number, default: 1 },
  gatewayIds: { type: [String], default: [] },
  backupGatewayId: { type: String },
  conditions: { type: [conditionSchema], default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  deletedAt: { type: Date },
}, { timestamps: true });

export const RoutingRuleModel = model<RoutingRuleAttrs>('RoutingRule', routingRuleSchema);
