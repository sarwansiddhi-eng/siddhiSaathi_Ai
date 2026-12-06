import TimelineEvent from '../models/TimelineEvent.js';
import Memory from '../models/Memory.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess, requireCaregiverOf } from '../utils/patientAccess.js';
import { requireId, isStr, optStr, parseDate } from '../utils/validators.js';
import { parseImageFields } from '../utils/imageFields.js';

const CATS = ['childhood', 'education', 'family', 'career', 'marriage', 'travel', 'celebration', 'achievement', 'other'];

const loadOwned = async (id, caregiverId) => {
  requireId(id, 'timeline event ID');
  const e = await TimelineEvent.findOne({ _id: id, caregiver: caregiverId, isActive: true });
  if (!e) throw new AppError('Timeline event not found.', 404);
  return e;
};

// POST /api/timeline  (caregiver)
export const createEvent = asyncHandler(async (req, res) => {
  const { patientId, title, description, eventDate, category } = req.body;
  if (typeof patientId !== 'string' || !isStr(title, { max: 200 })) throw new AppError('Patient ID and a title are required.', 400);
  const date = parseDate(eventDate, 'Event date');
  if (!date) throw new AppError('Event date is required.', 400);
  if (category !== undefined && !CATS.includes(category)) throw new AppError('Invalid category.', 400);
  const { patient } = await requireCaregiverOf(patientId, req.user);
  const event = await TimelineEvent.create({
    patient: patient._id, caregiver: req.user._id, title: title.trim(),
    description: optStr(description, 5000, 'Description'), eventDate: date, category: category || 'other',
    ...parseImageFields(req.body, patient._id.toString())
  });
  res.status(201).json({ success: true, message: 'Timeline event created.', event });
});

// GET /api/timeline/patient/:patientId?year=1975&category=family&includeMemories=true
// Life events plus caregiver-approved memories that have an event date, oldest first.
export const getTimeline = asyncHandler(async (req, res) => {
  await getPatientAccess(req.params.patientId, req.user);
  const { year, category } = req.query;
  const range = {};
  if (year !== undefined) {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 1850 || y > 2200) throw new AppError('Year must be a valid 4-digit year.', 400);
    range.$gte = new Date(Date.UTC(y, 0, 1));
    range.$lt = new Date(Date.UTC(y + 1, 0, 1));
  }
  const eventFilter = { patient: req.params.patientId, isActive: true };
  const memFilter = { patient: req.params.patientId, isActive: true, approvalStatus: 'approved', eventDate: { $ne: null } };
  if (year !== undefined) { eventFilter.eventDate = range; memFilter.eventDate = range; }
  if (category) {
    if (!CATS.includes(category)) throw new AppError('Invalid category.', 400);
    eventFilter.category = category;
    memFilter.category = category;
  }
  const events = await TimelineEvent.find(eventFilter).select('-caregiver');
  const items = events.map((e) => ({ source: 'event', id: e._id, title: e.title, description: e.description, eventDate: e.eventDate, category: e.category, imageUrl: e.imageUrl }));

  if (req.query.includeMemories !== 'false') {
    const memories = await Memory.find(memFilter).select('-caregiver');
    memories.forEach((m) => items.push({ source: 'memory', id: m._id, title: m.title, description: m.description, eventDate: m.eventDate, category: m.category, imageUrl: m.imageUrl, people: m.people }));
  }
  items.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
  res.status(200).json({ success: true, count: items.length, timeline: items });
});

// PUT /api/timeline/:id  (caregiver)
export const updateEvent = asyncHandler(async (req, res) => {
  const e = await loadOwned(req.params.id, req.user._id);
  const b = req.body;
  if (b.title !== undefined) {
    if (!isStr(b.title, { max: 200 })) throw new AppError('Title cannot be empty.', 400);
    e.title = b.title.trim();
  }
  if (b.description !== undefined) e.description = optStr(b.description, 5000, 'Description');
  if (b.eventDate !== undefined) {
    const d = parseDate(b.eventDate, 'Event date');
    if (!d) throw new AppError('Event date cannot be empty.', 400);
    e.eventDate = d;
  }
  if (b.category !== undefined) {
    if (!CATS.includes(b.category)) throw new AppError('Invalid category.', 400);
    e.category = b.category;
  }
  Object.assign(e, parseImageFields(b, e.patient.toString()));
  await e.save();
  res.status(200).json({ success: true, message: 'Timeline event updated.', event: e });
});

// DELETE /api/timeline/:id  (caregiver, soft delete)
export const deleteEvent = asyncHandler(async (req, res) => {
  const e = await loadOwned(req.params.id, req.user._id);
  e.isActive = false;
  await e.save();
  res.status(200).json({ success: true, message: 'Timeline event deleted.' });
});
