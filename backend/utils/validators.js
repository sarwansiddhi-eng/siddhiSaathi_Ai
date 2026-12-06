import mongoose from 'mongoose';
import AppError from './AppError.js';

export const isValidId = (id) => typeof id === 'string' && mongoose.isValidObjectId(id);

export const requireId = (id, label = 'ID') => {
  if (!isValidId(id)) throw new AppError(`Invalid ${label}.`, 400);
  return id;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (v) => typeof v === 'string' && v.length <= 254 && EMAIL_RE.test(v.trim());

export const isStr = (v, { min = 1, max = 5000 } = {}) =>
  typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;

export const optStr = (v, max = 5000, label = 'Field') => {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string' || v.trim().length > max) throw new AppError(`${label} must be text up to ${max} characters.`, 400);
  return v.trim();
};

export const isPhone = (v) => typeof v === 'string' && /^[+\d][\d\s-]{6,19}$/.test(v.trim());

export const validatePassword = (pw) => {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 128) {
    throw new AppError('Password must be 8 to 128 characters long.', 400);
  }
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    throw new AppError('Password must contain at least one letter and one number.', 400);
  }
};

export const parseDate = (v, label = 'Date') => {
  if (v === undefined || v === null || v === '') return null;
  const d = new Date(v);
  if (typeof v === 'object' || Number.isNaN(d.getTime())) throw new AppError(`${label} is not a valid date.`, 400);
  return d;
};

export const pick = (obj, fields) => {
  const out = {};
  for (const f of fields) if (obj[f] !== undefined) out[f] = obj[f];
  return out;
};

export const parsePeople = (people) => {
  if (people === undefined) return undefined;
  if (!Array.isArray(people) || people.length > 30) throw new AppError('People must be a list of up to 30 entries.', 400);
  return people.map((p) => {
    if (!p || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 100 ||
        (p.relationship !== undefined && (typeof p.relationship !== 'string' || p.relationship.length > 100))) {
      throw new AppError('Each person must have a name and an optional relationship (text).', 400);
    }
    return { name: p.name.trim(), relationship: (p.relationship || '').trim() };
  });
};
