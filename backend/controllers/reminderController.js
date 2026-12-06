import Reminder from '../models/Reminder.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess, requireCaregiverOf } from '../utils/patientAccess.js';
import { requireId, isStr, optStr, parseDate } from '../utils/validators.js';
import { localParts, occursOn, completedOn, isDueNow } from '../services/reminderScheduler.js';

const TYPES = ['medicine', 'food', 'water', 'appointment', 'exercise', 'activity', 'custom', 'other'];
const REPEATS = ['once', 'daily', 'weekly'];
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const loadOwned = async (id, caregiverId) => {
  requireId(id, 'reminder ID');
  const r = await Reminder.findOne({ _id: id, caregiver: caregiverId });
  if (!r) throw new AppError('Reminder not found.', 404);
  return r;
};

const decorate = (r, lp) => {
  const o = r.toObject();
  o.completedToday = completedOn(r, lp.dateStr);
  o.dueNow = isDueNow(r);
  return o;
};

const validateFields = (r) => {
  if (!TIME_RE.test(r.reminderTime || '')) throw new AppError('Reminder time must be in HH:MM (24-hour) format.', 400);
  if (!TYPES.includes(r.type)) throw new AppError(`Invalid reminder type. Use one of: ${TYPES.join(', ')}.`, 400);
  if (!REPEATS.includes(r.repeat)) throw new AppError('Invalid repeat option.', 400);
  if (r.days.some((d) => !DAYS.includes(d))) throw new AppError('Days must be weekday names, e.g. "monday".', 400);
  if (r.endDate && r.startDate && r.endDate < r.startDate) throw new AppError('End date cannot be before start date.', 400);
};

// POST /api/reminders  (caregiver)
export const createReminder = asyncHandler(async (req, res) => {
  const { patientId, title, description, type, reminderTime, repeat, days, startDate, endDate } = req.body;
  if (typeof patientId !== 'string') throw new AppError('Valid patient ID is required.', 400);
  if (!isStr(title, { max: 200 })) throw new AppError('Reminder title is required.', 400);
  const { patient } = await requireCaregiverOf(patientId, req.user);
  if (days !== undefined && !Array.isArray(days)) throw new AppError('Days must be a list.', 400);

  const draft = new Reminder({
    patient: patient._id,
    caregiver: req.user._id,
    title: title.trim(),
    description: optStr(description, 2000, 'Description'),
    type: type || 'other',
    reminderTime,
    repeat: repeat || 'daily',
    days: days || [],
    startDate: parseDate(startDate, 'Start date') || new Date(),
    endDate: parseDate(endDate, 'End date')
  });
  validateFields(draft);
  await draft.save();
  res.status(201).json({ success: true, message: 'Reminder created successfully.', reminder: draft });
});

// GET /api/reminders/patient/:patientId?status=all  (caregiver sees disabled ones with status=all)
export const getReminders = asyncHandler(async (req, res) => {
  const { isCaregiver } = await getPatientAccess(req.params.patientId, req.user);
  const filter = { patient: req.params.patientId };
  if (!(isCaregiver && req.query.status === 'all')) filter.isActive = true;
  const reminders = await Reminder.find(filter).sort({ reminderTime: 1 });
  const lp = localParts();
  res.status(200).json({ success: true, count: reminders.length, reminders: reminders.map((r) => decorate(r, lp)) });
});

// GET /api/reminders/patient/:patientId/today  (today's schedule with completion state)
export const getTodayReminders = asyncHandler(async (req, res) => {
  await getPatientAccess(req.params.patientId, req.user);
  const lp = localParts();
  const all = await Reminder.find({ patient: req.params.patientId, isActive: true }).sort({ reminderTime: 1 });
  const today = all.filter((r) => occursOn(r, lp)).map((r) => decorate(r, lp));
  res.status(200).json({ success: true, date: lp.dateStr, count: today.length, reminders: today });
});

// GET /api/reminders/patient/:patientId/due  (reminders whose time has arrived and are not done; poll this from the app)
export const getDueReminders = asyncHandler(async (req, res) => {
  await getPatientAccess(req.params.patientId, req.user);
  const all = await Reminder.find({ patient: req.params.patientId, isActive: true });
  const lp = localParts();
  const due = all.filter((r) => isDueNow(r, new Date(), 24 * 60)).map((r) => decorate(r, lp));
  res.status(200).json({ success: true, count: due.length, reminders: due });
});

// PUT /api/reminders/:id  (caregiver)
export const updateReminder = asyncHandler(async (req, res) => {
  const r = await loadOwned(req.params.id, req.user._id);
  const b = req.body;
  if (b.title !== undefined) {
    if (!isStr(b.title, { max: 200 })) throw new AppError('Reminder title is required.', 400);
    r.title = b.title.trim();
  }
  if (b.description !== undefined) r.description = optStr(b.description, 2000, 'Description');
  for (const f of ['type', 'reminderTime', 'repeat']) if (b[f] !== undefined) r[f] = b[f];
  if (b.days !== undefined) {
    if (!Array.isArray(b.days)) throw new AppError('Days must be a list.', 400);
    r.days = b.days;
  }
  if (b.startDate !== undefined) r.startDate = parseDate(b.startDate, 'Start date') || new Date();
  if (b.endDate !== undefined) r.endDate = parseDate(b.endDate, 'End date');
  validateFields(r);
  // A changed schedule should trigger again.
  if (['reminderTime', 'repeat', 'days', 'startDate'].some((f) => b[f] !== undefined)) {
    r.lastTriggeredOn = '';
    if (r.repeat === 'once') r.isCompleted = false;
  }
  await r.save();
  res.status(200).json({ success: true, message: 'Reminder updated successfully.', reminder: r });
});

const setActive = (value) => asyncHandler(async (req, res) => {
  const r = await loadOwned(req.params.id, req.user._id);
  r.isActive = value === 'toggle' ? !r.isActive : value;
  await r.save();
  res.status(200).json({ success: true, message: `Reminder ${r.isActive ? 'enabled' : 'disabled'}.`, reminder: r });
});
// PATCH /api/reminders/:id/toggle | /enable | /disable
export const toggleReminder = setActive('toggle');
export const enableReminder = setActive(true);
export const disableReminder = setActive(false);

// PATCH /api/reminders/:id/complete   body: { completed: true|false }  (the patient or their caregiver)
export const completeReminder = asyncHandler(async (req, res) => {
  requireId(req.params.id, 'reminder ID');
  const r = await Reminder.findById(req.params.id);
  if (!r) throw new AppError('Reminder not found.', 404);
  await getPatientAccess(r.patient.toString(), req.user).catch(() => { throw new AppError('Reminder not found.', 404); });
  if (!r.isActive) throw new AppError('This reminder is disabled.', 409);
  const completed = req.body.completed === undefined ? true : req.body.completed;
  if (typeof completed !== 'boolean') throw new AppError('completed must be true or false.', 400);

  if (completed) {
    r.isCompleted = r.repeat === 'once';
    r.lastCompletedAt = new Date();
    r.lastCompletedBy = req.user._id;
  } else {
    r.isCompleted = false;
    r.lastCompletedAt = null;
    r.lastCompletedBy = null;
  }
  await r.save();
  res.status(200).json({ success: true, message: completed ? 'Well done! Reminder marked as completed.' : 'Reminder marked as not completed.', reminder: decorate(r, localParts()) });
});

// DELETE /api/reminders/:id  (caregiver)
export const deleteReminder = asyncHandler(async (req, res) => {
  const r = await loadOwned(req.params.id, req.user._id);
  await r.deleteOne();
  res.status(200).json({ success: true, message: 'Reminder deleted successfully.' });
});
