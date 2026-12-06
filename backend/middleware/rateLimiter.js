import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false,
    message: { success: false, message },
    skip: () => process.env.NODE_ENV === 'test'
  });

export const apiLimiter = make(15 * 60 * 1000, 600, 'Too many requests. Please slow down.');
export const authLimiter = make(15 * 60 * 1000, 20, 'Too many login attempts. Please try again in 15 minutes.');
export const aiLimiter = make(60 * 1000, 15, 'Too many AI requests. Please wait a minute and try again.');
export const uploadLimiter = make(60 * 1000, 20, 'Too many uploads. Please wait a minute and try again.');
export const emergencyLimiter = make(60 * 1000, 10, 'Too many emergency requests. If this is urgent, call your caregiver directly.');
