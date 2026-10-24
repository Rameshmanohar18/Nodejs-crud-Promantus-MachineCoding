import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  email: { type: String, required: true, lowercase: true, trim: true },
  department: { type: String, required: true, trim: true, maxlength: 100 },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
employeeSchema.index({ email: 1 }, { unique: true });
employeeSchema.index({ deletedAt: 1, department: 1, createdAt: -1, _id: -1 });

const paymentEventSchema = new mongoose.Schema({
  providerEventId: { type: String, required: true },
  state: { type: String, enum: ['processing', 'completed', 'failed'], required: true },
}, { timestamps: true });
paymentEventSchema.index({ providerEventId: 1 }, { unique: true });

const processedEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true },
  state: { type: String, enum: ['processing', 'completed', 'failed'], required: true },
  error: String,
  completedAt: Date,
}, { timestamps: true });
processedEventSchema.index({ eventId: 1 }, { unique: true });

export const Employee = mongoose.models.Employee || mongoose.model('Employee', employeeSchema);
export const PaymentEvent = mongoose.models.PaymentEvent || mongoose.model('PaymentEvent', paymentEventSchema);
export const ProcessedEvent = mongoose.models.ProcessedEvent || mongoose.model('ProcessedEvent', processedEventSchema);
