import Memory from '../models/Memory.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess, requireCaregiverOf } from '../utils/patientAccess.js';
import { requireId, isStr, optStr, parseDate, parsePeople } from '../utils/validators.js';
import { parseImageFields } from '../utils/imageFields.js';

const CATEGORIES = ['family', 'childhood', 'friends', 'education', 'career', 'travel', 'celebration', 'other'];
const STATUSES = ['pending', 'approved', 'rejected'];

const loadOwnedMemory = async (id, caregiverId) => {
  requireId(id, 'memory ID');
  const memory = await Memory.findOne({ _id: id, caregiver: caregiverId, isActive: true });
  if (!memory) throw new AppError('Memory not found.', 404);
  return memory;
};

// POST /api/memories
export const createMemory = asyncHandler(async (req, res) => {
  const { patientId, title, description, category, people, eventDate } = req.body;
  if (typeof patientId !== 'string' || !isStr(title, { max: 200 })) {
    throw new AppError('Patient ID and a valid memory title are required.', 400);
  }
  if (category !== undefined && !CATEGORIES.includes(category)) throw new AppError('Invalid category.', 400);
  const { patient } = await requireCaregiverOf(patientId, req.user);

  const memory = await Memory.create({
    patient: patient._id,
    caregiver: req.user._id,
    title: title.trim(),
    description: optStr(description, 5000, 'Description'),
    category: category || 'other',
    people: parsePeople(people) || [],
    eventDate: parseDate(eventDate, 'Event date'),
    ...parseImageFields(req.body, patient._id.toString()),
    approvalStatus: 'pending'
  });
  res.status(201).json({ success: true, message: 'Memory created. Caregiver approval is pending.', memory });
});

// GET /api/memories/patient/:patientId?status=pending|approved|rejected|all  (caregiver)
// Patients always receive approved memories only.
export const getMemories = asyncHandler(async (req, res) => {
  const { isPatient } = await getPatientAccess(req.params.patientId, req.user);
  const filter = { patient: req.params.patientId, isActive: true };
  if (isPatient) {
    filter.approvalStatus = 'approved';
  } else if (req.query.status && req.query.status !== 'all') {
    if (!STATUSES.includes(req.query.status)) throw new AppError('Invalid status filter.', 400);
    filter.approvalStatus = req.query.status;
  }
  if (req.query.category) {
    if (!CATEGORIES.includes(req.query.category)) throw new AppError('Invalid category.', 400);
    filter.category = req.query.category;
  }
  const memories = await Memory.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: memories.length, memories });
});

// GET /api/memories/patient/:patientId/approved  (patient-facing list: approved only, for everyone)
export const getApprovedMemories = asyncHandler(async (req, res) => {
  await getPatientAccess(req.params.patientId, req.user);
  const memories = await Memory.find({ patient: req.params.patientId, isActive: true, approvalStatus: 'approved' })
    .select('-caregiver').sort({ eventDate: -1, createdAt: -1 });
  res.status(200).json({ success: true, count: memories.length, memories });
});

// GET /api/memories/:id
export const getMemoryById = asyncHandler(async (req, res) => {
  requireId(req.params.id, 'memory ID');
  const memory = await Memory.findOne({ _id: req.params.id, isActive: true });
  if (!memory) throw new AppError('Memory not found.', 404);
  const { isPatient } = await getPatientAccess(memory.patient.toString(), req.user).catch(() => {
    throw new AppError('Memory not found.', 404);
  });
  if (isPatient && memory.approvalStatus !== 'approved') throw new AppError('Memory not found.', 404);
  res.status(200).json({ success: true, memory });
});

// PUT /api/memories/:id  (editing resets approval, so changed content is re-reviewed)
export const updateMemory = asyncHandler(async (req, res) => {
  const memory = await loadOwnedMemory(req.params.id, req.user._id);
  const b = req.body;
  if (b.title !== undefined) {
    if (!isStr(b.title, { max: 200 })) throw new AppError('Memory title cannot be empty.', 400);
    memory.title = b.title.trim();
  }
  if (b.description !== undefined) memory.description = optStr(b.description, 5000, 'Description');
  if (b.category !== undefined) {
    if (!CATEGORIES.includes(b.category)) throw new AppError('Invalid category.', 400);
    memory.category = b.category;
  }
  if (b.people !== undefined) memory.people = parsePeople(b.people);
  if (b.eventDate !== undefined) memory.eventDate = parseDate(b.eventDate, 'Event date');
  Object.assign(memory, parseImageFields(b, memory.patient.toString()));
  memory.approvalStatus = 'pending';
  memory.reviewedAt = null;
  await memory.save();
  res.status(200).json({ success: true, message: 'Memory updated. Caregiver approval is required again.', memory });
});

const review = (status, message) => asyncHandler(async (req, res) => {
  const memory = await loadOwnedMemory(req.params.id, req.user._id);
  memory.approvalStatus = status;
  memory.reviewedAt = new Date();
  await memory.save();
  res.status(200).json({ success: true, message, memory });
});

// PATCH /api/memories/:id/approve
export const approveMemory = review('approved', 'Memory approved successfully.');
// PATCH /api/memories/:id/reject
export const rejectMemory = review('rejected', 'Memory rejected. It will not be shown to the patient or used by AI.');

// DELETE /api/memories/:id  (soft delete)
export const deleteMemory = asyncHandler(async (req, res) => {
  const memory = await loadOwnedMemory(req.params.id, req.user._id);
  memory.isActive = false;
  memory.approvalStatus = 'rejected';
  await memory.save();
  res.status(200).json({ success: true, message: 'Memory deleted successfully.' });
});
