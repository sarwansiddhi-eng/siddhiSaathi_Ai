import mongoose from 'mongoose';

const emergencyAlertSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  message: { type: String, trim: true, maxlength: 500, default: 'I need help.' },
  status: { type: String, enum: ['pending', 'acknowledged', 'resolved'], default: 'pending', index: true },
  acknowledgedAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null },
  resolutionNote: { type: String, trim: true, maxlength: 500, default: '' },
  // The system only STORES alerts. No SMS / email / push is sent unless an external
  // notification provider is wired into services/notificationService.js.
  notificationSent: { type: Boolean, default: false }
}, { timestamps: true });

emergencyAlertSchema.index({ caregiver: 1, status: 1, createdAt: -1 });

export default mongoose.model('EmergencyAlert', emergencyAlertSchema);
