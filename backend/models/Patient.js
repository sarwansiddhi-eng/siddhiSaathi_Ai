
import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },

    caregiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    dateOfBirth: {
      type: Date,
      default: null
    },

    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      default: 'prefer_not_to_say'
    },

    preferredLanguage: {
      type: String,
      enum: ['english', 'hindi'],
      default: 'hindi'
    },

    address: {
      type: String,
      default: ''
    },

    emergencyContact: {
      name: { type: String, default: '' },
      relationship: { type: String, default: '' },
      phone: { type: String, default: '' }
    },

    medicalNotes: {
      type: String,
      default: ''
    },

    interests: [{
      type: String
    }],

    // Caregiver-managed list of people to contact in an emergency (the older single
    // emergencyContact field above is kept for backward compatibility).
    emergencyContacts: [{
      name: { type: String, trim: true, required: true, maxlength: 100 },
      relationship: { type: String, trim: true, default: '', maxlength: 100 },
      phone: { type: String, trim: true, required: true, maxlength: 25 }
    }],

    isActive: {
      type: Boolean,
      default: true
    },

    profileCompleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

patientSchema.index({ caregiver: 1, isActive: 1 });

const Patient = mongoose.model('Patient', patientSchema);

export default Patient;