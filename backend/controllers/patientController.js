import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess, requireCaregiverOf, getOwnPatientRecord } from '../utils/patientAccess.js';
import { isEmail, isStr, isPhone, optStr, parseDate, validatePassword } from '../utils/validators.js';

const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];
const LANGS = ['english', 'hindi'];

// Patients must not see caregiver-only fields.
const forRole = (patient, isPatient) => {
  const obj = patient.toObject ? patient.toObject() : patient;
  if (isPatient) delete obj.medicalNotes;
  return obj;
};

const parseContact = (c, label) => {
  if (!c || typeof c.name !== 'string' || !c.name.trim() || c.name.length > 100 || !isPhone(c.phone)) {
    throw new AppError(`${label} needs a name and a valid phone number.`, 400);
  }
  if (c.relationship !== undefined && (typeof c.relationship !== 'string' || c.relationship.length > 100)) {
    throw new AppError(`${label} relationship is invalid.`, 400);
  }
  return { name: c.name.trim(), relationship: (c.relationship || '').trim(), phone: c.phone.trim() };
};

// Validates profile fields shared by create and update. Returns only valid, whitelisted fields.
const parseProfile = (b) => {
  const out = {};
  if (b.dateOfBirth !== undefined) {
    const d = parseDate(b.dateOfBirth, 'Date of birth');
    if (d && d > new Date()) throw new AppError('Date of birth cannot be in the future.', 400);
    out.dateOfBirth = d;
  }
  if (b.gender !== undefined) {
    if (!GENDERS.includes(b.gender)) throw new AppError('Invalid gender value.', 400);
    out.gender = b.gender;
  }
  if (b.preferredLanguage !== undefined) {
    if (!LANGS.includes(b.preferredLanguage)) throw new AppError('Preferred language must be english or hindi.', 400);
    out.preferredLanguage = b.preferredLanguage;
  }
  if (b.address !== undefined) out.address = optStr(b.address, 500, 'Address');
  if (b.medicalNotes !== undefined) out.medicalNotes = optStr(b.medicalNotes, 2000, 'Medical notes');
  if (b.interests !== undefined) {
    if (!Array.isArray(b.interests) || b.interests.length > 20 || b.interests.some((i) => typeof i !== 'string' || !i.trim() || i.length > 60)) {
      throw new AppError('Interests must be a list of up to 20 short texts.', 400);
    }
    out.interests = b.interests.map((i) => i.trim());
  }
  if (b.emergencyContact !== undefined) {
    const c = b.emergencyContact;
    const empty = !c || (!c.name && !c.phone);
    out.emergencyContact = empty ? { name: '', relationship: '', phone: '' } : parseContact(c, 'Emergency contact');
  }
  if (b.emergencyContacts !== undefined) {
    if (!Array.isArray(b.emergencyContacts) || b.emergencyContacts.length > 10) throw new AppError('Emergency contacts must be a list of up to 10.', 400);
    out.emergencyContacts = b.emergencyContacts.map((c) => parseContact(c, 'Each emergency contact'));
  }
  if (b.profileCompleted !== undefined) {
    if (typeof b.profileCompleted !== 'boolean') throw new AppError('profileCompleted must be true or false.', 400);
    out.profileCompleted = b.profileCompleted;
  }
  return out;
};

// POST /api/patients  (caregiver creates a patient and the patient's login)
export const createPatient = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!isStr(name, { max: 100 }) || !isEmail(email) || typeof password !== 'string') {
    throw new AppError('Patient name, a valid email and a password are required.', 400);
  }
  if (phone !== undefined && phone !== '' && !isPhone(phone)) throw new AppError('Phone number is invalid.', 400);
  validatePassword(password);
  const profile = parseProfile(req.body);

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) throw new AppError('Email is already registered.', 409);

  const user = await User.create({
    name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12),
    phone: phone ? phone.trim() : '', role: 'patient'
  });
  let patient;
  try {
    patient = await Patient.create({ user: user._id, caregiver: req.user._id, ...profile });
  } catch (err) {
    await User.deleteOne({ _id: user._id }); // roll back the half-created account
    throw err;
  }
  await patient.populate('user', 'name email phone profileImage');
  res.status(201).json({ success: true, message: 'Patient created successfully.', patient });
});

// GET /api/patients/my-patients  (also GET /api/patients)
export const getMyPatients = asyncHandler(async (req, res) => {
  const patients = await Patient.find({ caregiver: req.user._id, isActive: { $ne: false } })
    .populate('user', 'name email phone profileImage')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: patients.length, patients });
});

// GET /api/patients/me  (logged-in patient's own record)
export const getMyPatientRecord = asyncHandler(async (req, res) => {
  const p = await getOwnPatientRecord(req.user);
  await p.populate([{ path: 'user', select: 'name email phone profileImage' }, { path: 'caregiver', select: 'name email phone' }]);
  res.status(200).json({ success: true, patient: forRole(p, true) });
});

// PUT /api/patients/me/preferences  (patient may change only their language)
export const updateMyPreferences = asyncHandler(async (req, res) => {
  const p = await getOwnPatientRecord(req.user);
  if (!LANGS.includes(req.body.preferredLanguage)) throw new AppError('Preferred language must be english or hindi.', 400);
  p.preferredLanguage = req.body.preferredLanguage;
  await p.save();
  res.status(200).json({ success: true, message: 'Preferences updated.', preferredLanguage: p.preferredLanguage });
});

// GET /api/patients/:id
export const getPatientProfile = asyncHandler(async (req, res) => {
  const { patient, isPatient } = await getPatientAccess(req.params.id, req.user, { populate: true });
  res.status(200).json({ success: true, patient: forRole(patient, isPatient) });
});

// PUT /api/patients/:id  (assigned caregiver only)
export const updatePatientProfile = asyncHandler(async (req, res) => {
  const { patient } = await requireCaregiverOf(req.params.id, req.user);
  const updates = parseProfile(req.body);
  Object.assign(patient, updates);

  // The caregiver may also correct the patient's display name / phone.
  if (req.body.name !== undefined || req.body.phone !== undefined) {
    const user = await User.findById(patient.user);
    if (req.body.name !== undefined) {
      if (!isStr(req.body.name, { max: 100 })) throw new AppError('Name is invalid.', 400);
      user.name = req.body.name.trim();
    }
    if (req.body.phone !== undefined) {
      if (req.body.phone !== '' && !isPhone(req.body.phone)) throw new AppError('Phone number is invalid.', 400);
      user.phone = req.body.phone.trim();
    }
    await user.save();
  }
  await patient.save();
  await patient.populate('user', 'name email phone profileImage');
  res.status(200).json({ success: true, message: 'Patient profile updated successfully.', patient });
});

// PUT /api/patients/:id/password  (caregiver resets the patient's password)
export const resetPatientPassword = asyncHandler(async (req, res) => {
  const { patient } = await requireCaregiverOf(req.params.id, req.user);
  validatePassword(req.body.newPassword);
  const user = await User.findById(patient.user).select('+password');
  user.password = await bcrypt.hash(req.body.newPassword, 12);
  user.passwordChangedAt = new Date();
  await user.save();
  res.status(200).json({ success: true, message: 'Patient password reset successfully.' });
});

// DELETE /api/patients/:id  (safe deactivation - data is kept, login is disabled)
export const deactivatePatient = asyncHandler(async (req, res) => {
  const { patient } = await requireCaregiverOf(req.params.id, req.user);
  patient.isActive = false;
  await patient.save();
  await User.updateOne({ _id: patient.user }, { $set: { isActive: false } });
  res.status(200).json({ success: true, message: 'Patient deactivated. Their data is kept and can be restored.' });
});

// PATCH /api/patients/:id/reactivate
export const reactivatePatient = asyncHandler(async (req, res) => {
  const { patient } = await requireCaregiverOf(req.params.id, req.user, { includeInactive: true });
  patient.isActive = true;
  await patient.save();
  await User.updateOne({ _id: patient.user }, { $set: { isActive: true } });
  res.status(200).json({ success: true, message: 'Patient reactivated.' });
});
