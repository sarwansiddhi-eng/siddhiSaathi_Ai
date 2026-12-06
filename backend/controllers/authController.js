import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isEmail, isStr, isPhone, validatePassword } from '../utils/validators.js';

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d', algorithm: 'HS256' });

const publicUser = (user, patientId = null) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  profileImage: user.profileImage,
  ...(patientId ? { patientId } : {})
});

// POST /api/auth/register  (caregiver self-registration only)
// Patient accounts are created by their caregiver (POST /api/patients) so nobody can attach
// themselves to a caregiver's patient list.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role = 'caregiver' } = req.body;

  if (role !== 'caregiver') {
    throw new AppError('Only caregivers can register. Patient accounts are created by their caregiver.', 403);
  }
  if (!isStr(name, { max: 100 }) || !isEmail(email) || typeof password !== 'string') {
    throw new AppError('A valid name, email and password are required.', 400);
  }
  if (phone !== undefined && phone !== '' && !isPhone(phone)) throw new AppError('Phone number is invalid.', 400);
  validatePassword(password);

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) throw new AppError('Email is already registered.', 409);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
    phone: phone ? phone.trim() : '',
    role: 'caregiver'
  });

  res.status(201).json({ success: true, message: 'Account registered successfully.', token: generateToken(user._id), user: publicUser(user) });
});

// POST /api/auth/login  (caregiver and patient)
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!isEmail(email) || typeof password !== 'string' || !password) {
    throw new AppError('Email and password are required.', 400);
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  const ok = user && user.isActive && (await bcrypt.compare(password, user.password));
  if (!ok) throw new AppError('Invalid email or password.', 401);

  let patientId = null;
  if (user.role === 'patient') {
    const patient = await Patient.findOne({ user: user._id, isActive: { $ne: false } }).select('_id');
    if (!patient) throw new AppError('Your account is no longer active. Please contact your caregiver.', 403);
    patientId = patient._id;
  }
  res.status(200).json({ success: true, message: 'Login successful.', token: generateToken(user._id), user: publicUser(user, patientId) });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  let patientId = null;
  if (req.user.role === 'patient') {
    const p = await Patient.findOne({ user: req.user._id, isActive: { $ne: false } }).select('_id');
    patientId = p?._id || null;
  }
  res.status(200).json({ success: true, user: publicUser(req.user, patientId) });
});

// PUT /api/auth/me  (own name / phone / profile image only; role and email cannot change here)
export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, profileImage } = req.body;
  if (name !== undefined) {
    if (!isStr(name, { max: 100 })) throw new AppError('Name is invalid.', 400);
    req.user.name = name.trim();
  }
  if (phone !== undefined) {
    if (phone !== '' && !isPhone(phone)) throw new AppError('Phone number is invalid.', 400);
    req.user.phone = phone.trim();
  }
  if (profileImage !== undefined) {
    if (typeof profileImage !== 'string' || (profileImage && !/^https:\/\/\S+$/i.test(profileImage)) || profileImage.length > 1000) {
      throw new AppError('Profile image must be a secure https link.', 400);
    }
    req.user.profileImage = profileImage.trim();
  }
  await req.user.save();
  res.status(200).json({ success: true, message: 'Profile updated successfully.', user: publicUser(req.user) });
});

// PUT /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== 'string' || !currentPassword) throw new AppError('Current password is required.', 400);
  validatePassword(newPassword);
  if (newPassword === currentPassword) throw new AppError('New password must be different from the current password.', 400);

  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, user.password))) throw new AppError('Current password is incorrect.', 401);

  user.password = await bcrypt.hash(newPassword, 12);
  user.passwordChangedAt = new Date();
  await user.save();
  // Old tokens are rejected from now on; return a fresh one so this session continues.
  res.status(200).json({ success: true, message: 'Password changed successfully.', token: generateToken(user._id) });
});

// POST /api/auth/logout
// JWTs are stateless: the client discards the token. Changing the password invalidates all older tokens.
export const logout = (req, res) =>
  res.status(200).json({ success: true, message: 'Logged out. Please delete the token on the client.' });
