import Memory from '../models/Memory.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess, getOwnPatientRecord } from '../utils/patientAccess.js';
import { isStr } from '../utils/validators.js';
import { chatWithCompanion, toApprovedFacts } from '../services/geminiService.js';

// Simple keyword check (English + Hindi). It only adds a "contact your caregiver" hint for the UI;
// the AI itself is also instructed to suggest this when someone sounds unsafe or distressed.
const DISTRESS = /\b(help|emergency|pain|hurt|lost|scared|afraid|fell|fall|dizzy|chest|can't breathe|cannot breathe|medicine|tablet|dose|dosage)\b|मदद|बचाओ|दर्द|चोट|खो गया|खो गई|डर|गिर|चक्कर|सांस|दवा|दवाई|गोली/i;

// POST /api/ai/chat   body: { message, language?, history?: [{role:'user'|'assistant', content}], patientId? (caregiver only) }
export const chat = asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;
  if (!isStr(message, { max: 1000 })) throw new AppError('Please type a message (up to 1000 characters).', 400);
  if (!Array.isArray(history) || history.length > 10 ||
      history.some((h) => !h || !['user', 'assistant'].includes(h.role) || !isStr(h.content, { max: 1000 }))) {
    throw new AppError('History must be up to 10 messages, each with a role (user/assistant) and content.', 400);
  }

  let patient;
  if (req.user.role === 'patient') {
    patient = await getOwnPatientRecord(req.user);
  } else {
    if (typeof req.body.patientId !== 'string') throw new AppError('patientId is required for caregivers.', 400);
    ({ patient } = await getPatientAccess(req.body.patientId, req.user));
  }
  const language = req.body.language || patient.preferredLanguage || 'english';
  if (!['english', 'hindi'].includes(language)) throw new AppError('Language must be english or hindi.', 400);

  const patientUser = await User.findById(patient.user).select('name');
  const memories = await Memory.find({ patient: patient._id, isActive: true, approvalStatus: 'approved' })
    .select('title description category people eventDate approvalStatus isActive').sort({ updatedAt: -1 }).limit(40);

  const reply = await chatWithCompanion({
    patientName: patientUser?.name,
    language,
    facts: toApprovedFacts(memories),
    interests: patient.interests || [],
    history,
    message: message.trim()
  });

  const suggestContactCaregiver = DISTRESS.test(message);
  let caregiverContact = null;
  if (suggestContactCaregiver) {
    const c = await User.findById(patient.caregiver).select('name phone');
    caregiverContact = c ? { name: c.name, phone: c.phone } : null;
  }
  res.status(200).json({ success: true, reply, language, usedMemoryCount: memories.length, suggestContactCaregiver, caregiverContact });
});
