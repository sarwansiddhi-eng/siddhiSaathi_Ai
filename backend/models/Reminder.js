import mongoose from 'mongoose';

const reminderSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    caregiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 2000 },
    // Caregiver-entered text only. The system never suggests or calculates dosages.
    type: {
      type: String,
      enum: ['medicine', 'food', 'water', 'appointment', 'exercise', 'activity', 'custom', 'other'],
      default: 'other'
    },
    reminderTime: { type: String, required: true }, // HH:MM, 24h, in APP_TIMEZONE
    repeat: { type: String, enum: ['once', 'daily', 'weekly'], default: 'daily' },
    days: [{ type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] }],
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },

    // Completion: for "once" reminders isCompleted is final; for repeating reminders
    // lastCompletedAt is compared with today's date.
    isCompleted: { type: Boolean, default: false },
    lastCompletedAt: { type: Date, default: null },
    lastCompletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Set by the scheduler so a reminder is only triggered once per occurrence.
    lastTriggeredOn: { type: String, default: '' } // "YYYY-MM-DD"
  },
  { timestamps: true }
);

export default mongoose.model('Reminder', reminderSchema);
