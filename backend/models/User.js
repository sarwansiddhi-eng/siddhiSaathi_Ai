
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false
    },

    role: {
      type: String,
      enum: ['caregiver', 'patient'],
      required: true
    },

    phone: {
      type: String,
      trim: true,
      default: ''
    },

    profileImage: {
      type: String,
      default: ''
    },

    isActive: {
      type: Boolean,
      default: true
    },

    passwordChangedAt: {
      type: Date,
      default: null,
      select: false
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model('User', userSchema);

export default User;