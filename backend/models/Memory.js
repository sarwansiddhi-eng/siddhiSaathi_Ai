import mongoose from 'mongoose';

const memorySchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 5000 },
    category: {
      type: String,
      enum: ['family', 'childhood', 'friends', 'education', 'career', 'travel', 'celebration', 'other'],
      default: 'other'
    },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    people: [{ _id: false, name: { type: String, trim: true }, relationship: { type: String, trim: true } }],
    eventDate: { type: Date, default: null },

    // pending -> approved | rejected. Only "approved" memories are shown to the patient
    // or sent to Gemini. aiApproved mirrors it for backward compatibility.
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    aiApproved: { type: Boolean, default: false },
    reviewedAt: { type: Date, default: null },

    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

memorySchema.pre('save', function () {
  this.aiApproved = this.approvalStatus === 'approved';
});

export default mongoose.model('Memory', memorySchema);
