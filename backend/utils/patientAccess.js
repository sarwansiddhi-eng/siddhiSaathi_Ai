import Patient from '../models/Patient.js';
import AppError from './AppError.js';
import { requireId } from './validators.js';

const idOf = (v) => (v?._id || v)?.toString();

// Loads a patient record and works out how the logged-in user relates to it.
// Unknown IDs, other caregivers' patients and other patients all fail the same way
// (404/403) so nothing about other accounts is revealed.
export const getPatientAccess = async (patientId, user, { populate = false, includeInactive = false } = {}) => {
  requireId(patientId, 'patient ID');
  const filter = { _id: patientId };
  if (!includeInactive) filter.isActive = { $ne: false };
  let q = Patient.findOne(filter);
  if (populate) q = q.populate('user', 'name email phone profileImage').populate('caregiver', 'name email phone');
  const patient = await q;
  if (!patient) throw new AppError('Patient not found.', 404);
  const isCaregiver = idOf(patient.caregiver) === user._id.toString();
  const isPatient = idOf(patient.user) === user._id.toString();
  if (!isCaregiver && !isPatient) throw new AppError('Patient not found.', 404);
  return { patient, isCaregiver, isPatient };
};

export const requireCaregiverOf = async (patientId, user, opts) => {
  const access = await getPatientAccess(patientId, user, opts);
  if (!access.isCaregiver) throw new AppError('Only the assigned caregiver can do this.', 403);
  return access;
};

// Resolves the Patient record for a logged-in patient user.
export const getOwnPatientRecord = async (user) => {
  const patient = await Patient.findOne({ user: user._id, isActive: { $ne: false } });
  if (!patient) throw new AppError('Patient profile not found.', 404);
  return patient;
};
