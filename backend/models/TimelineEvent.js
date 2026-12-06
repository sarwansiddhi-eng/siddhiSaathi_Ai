import mongoose from 'mongoose';

const timelineEventSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: '', maxlength: 5000 },
  eventDate: { type: Date, required: true },
  category: {
    type: String,
    enum: ['childhood', 'education', 'family', 'career', 'marriage', 'travel', 'celebration', 'achievement', 'other'],
    default: 'other'
  },
  imageUrl: { type: String, default: '' },
  imagePublicId: { type: String, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

timelineEventSchema.index({ patient: 1, eventDate: 1 });

export default mongoose.model('TimelineEvent', timelineEventSchema);
