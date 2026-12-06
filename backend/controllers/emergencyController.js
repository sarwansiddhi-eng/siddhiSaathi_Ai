import EmergencyAlert from '../models/EmergencyAlert.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getOwnPatientRecord } from '../utils/patientAccess.js';
import { requireId, optStr, isValidId } from '../utils/validators.js';
import { notifyEmergency } from '../services/notificationService.js';

const STATUSES = ['pending', 'acknowledged', 'resolved'];
const NOTICE = 'This alert has been saved for your caregiver to see in the app. SiddhiSaathi does not call, SMS or notify emergency services. In a real emergency, call your local emergency number.';

// POST /api/emergency  (patient)
export const createAlert = asyncHandler(async (req, res) => {
  const patient = await getOwnPatientRecord(req.user);
  const message = optStr(req.body.message, 500, 'Message') || 'I need help.';

  // A second tap within 2 minutes returns the same open alert instead of flooding the caregiver.
  const recent = await EmergencyAlert.findOne({
    patient: patient._id, status: 'pending', createdAt: { $gte: new Date(Date.now() - 2 * 60 * 1000) }
  });
  const alert = recent || await EmergencyAlert.create({ patient: patient._id, caregiver: patient.caregiver, message });
  if (!recent) {
    const result = await notifyEmergency(alert, req.user).catch(() => ({ delivered: false }));
    if (result.delivered) { alert.notificationSent = true; await alert.save(); }
  }

  const caregiver = await User.findById(patient.caregiver).select('name phone');
  res.status(recent ? 200 : 201).json({
    success: true,
    message: recent ? 'Your alert is already waiting for your caregiver.' : 'Emergency alert sent to your caregiver.',
    alert,
    notice: NOTICE,
    contact: { caregiver: caregiver ? { name: caregiver.name, phone: caregiver.phone } : null, emergencyContacts: patient.emergencyContacts, emergencyContact: patient.emergencyContact }
  });
});

// GET /api/emergency/mine  (patient: own alerts)
export const getMyAlerts = asyncHandler(async (req, res) => {
  const patient = await getOwnPatientRecord(req.user);
  const alerts = await EmergencyAlert.find({ patient: patient._id }).select('-caregiver').sort({ createdAt: -1 }).limit(50);
  res.status(200).json({ success: true, count: alerts.length, alerts });
});

// GET /api/emergency?status=pending&patientId=...&page=1&limit=20  (caregiver: own patients only)
export const getAlerts = asyncHandler(async (req, res) => {
  const filter = { caregiver: req.user._id };
  if (req.query.status) {
    if (!STATUSES.includes(req.query.status)) throw new AppError('Invalid status filter.', 400);
    filter.status = req.query.status;
  }
  if (req.query.patientId) {
    if (!isValidId(req.query.patientId)) throw new AppError('Invalid patient ID.', 400);
    filter.patient = req.query.patientId;
  }
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const [total, alerts] = await Promise.all([
    EmergencyAlert.countDocuments(filter),
    EmergencyAlert.find(filter).populate({ path: 'patient', select: 'user', populate: { path: 'user', select: 'name phone' } })
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
  ]);
  const pending = await EmergencyAlert.countDocuments({ caregiver: req.user._id, status: 'pending' });
  res.status(200).json({ success: true, total, pendingCount: pending, page, count: alerts.length, alerts });
});

const loadOwned = async (id, caregiverId) => {
  requireId(id, 'alert ID');
  const alert = await EmergencyAlert.findOne({ _id: id, caregiver: caregiverId });
  if (!alert) throw new AppError('Alert not found.', 404);
  return alert;
};

// GET /api/emergency/:id  (caregiver)
export const getAlertById = asyncHandler(async (req, res) => {
  const alert = await loadOwned(req.params.id, req.user._id);
  await alert.populate({ path: 'patient', select: 'user', populate: { path: 'user', select: 'name phone' } });
  res.status(200).json({ success: true, alert });
});

// PATCH /api/emergency/:id/acknowledge  (caregiver)
export const acknowledgeAlert = asyncHandler(async (req, res) => {
  const alert = await loadOwned(req.params.id, req.user._id);
  if (alert.status !== 'pending') throw new AppError(`Alert is already ${alert.status}.`, 409);
  alert.status = 'acknowledged';
  alert.acknowledgedAt = new Date();
  await alert.save();
  res.status(200).json({ success: true, message: 'Alert acknowledged.', alert });
});

// PATCH /api/emergency/:id/resolve  body: { note? }  (caregiver)
export const resolveAlert = asyncHandler(async (req, res) => {
  const alert = await loadOwned(req.params.id, req.user._id);
  if (alert.status === 'resolved') throw new AppError('Alert is already resolved.', 409);
  alert.resolutionNote = optStr(req.body.note, 500, 'Note');
  if (!alert.acknowledgedAt) alert.acknowledgedAt = new Date();
  alert.status = 'resolved';
  alert.resolvedAt = new Date();
  await alert.save();
  res.status(200).json({ success: true, message: 'Alert resolved.', alert });
});
