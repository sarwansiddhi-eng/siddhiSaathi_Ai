import GameSession from '../models/GameSession.js';
import Patient from '../models/Patient.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess } from '../utils/patientAccess.js';
import { localParts, toLocalDateStr } from '../services/reminderScheduler.js';

const PERIOD_DAYS = { daily: 1, weekly: 7, monthly: 30 };

const summarise = (sessions, days) => {
  const attempted = sessions.reduce((n, s) => n + (s.questionsAttempted || 0), 0);
  const correct = sessions.reduce((n, s) => n + (s.correctAnswers || 0), 0);
  const scores = sessions.map((s) => s.score || 0);
  const byDay = new Map();
  for (const s of sessions) {
    const d = toLocalDateStr(s.completedAt || s.createdAt);
    const row = byDay.get(d) || { date: d, gamesPlayed: 0, questionsAttempted: 0, correctAnswers: 0, scoreSum: 0 };
    row.gamesPlayed++; row.questionsAttempted += s.questionsAttempted || 0; row.correctAnswers += s.correctAnswers || 0; row.scoreSum += s.score || 0;
    byDay.set(d, row);
  }
  return {
    periodDays: days,
    gamesPlayed: sessions.length,
    totalQuestionsAttempted: attempted,
    totalCorrectAnswers: correct,
    accuracyPercent: attempted ? Math.round((correct / attempted) * 100) : 0,
    averageScore: sessions.length ? Math.round(scores.reduce((a, b) => a + b, 0) / sessions.length) : 0,
    bestScore: scores.length ? Math.max(...scores) : 0,
    totalDurationSeconds: sessions.reduce((n, s) => n + (s.duration || 0), 0),
    daily: [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date))
      .map(({ scoreSum, ...r }) => ({ ...r, averageScore: Math.round(scoreSum / r.gamesPlayed) })),
    recentActivity: sessions.slice(0, 5).map(brief)
  };
};

const brief = (s) => ({
  sessionId: s._id, gameType: s.gameType, language: s.language, status: s.status,
  totalQuestions: s.totalQuestions, questionsAttempted: s.questionsAttempted, correctAnswers: s.correctAnswers,
  score: s.score, duration: s.duration, completedAt: s.completedAt, createdAt: s.createdAt
});

const completedSince = (patientId, days) => {
  // Start of the local day (days-1) days ago, approximated in UTC with a one-day margin and then trimmed by local date.
  const since = new Date(Date.now() - days * 24 * 3600 * 1000);
  return GameSession.find({ patient: patientId, status: 'completed', completedAt: { $gte: since } })
    .select('-questions').sort({ completedAt: -1 }).limit(1000);
};

// GET /api/activities/patient/:patientId?page=1&limit=20
// Completed game history (answers and correct answers are not included here).
export const getHistory = asyncHandler(async (req, res) => {
  await getPatientAccess(req.params.patientId, req.user);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const filter = { patient: req.params.patientId, status: 'completed' };
  const [total, sessions] = await Promise.all([
    GameSession.countDocuments(filter),
    GameSession.find(filter).select('-questions').sort({ completedAt: -1 }).skip((page - 1) * limit).limit(limit)
  ]);
  res.status(200).json({ success: true, total, page, pages: Math.ceil(total / limit), count: sessions.length, activities: sessions.map(brief) });
});

// GET /api/activities/patient/:patientId/summary?period=daily|weekly|monthly
export const getSummary = asyncHandler(async (req, res) => {
  await getPatientAccess(req.params.patientId, req.user);
  const period = req.query.period || 'weekly';
  if (!PERIOD_DAYS[period]) throw new AppError('Period must be daily, weekly or monthly.', 400);
  const days = PERIOD_DAYS[period];
  const startStr = (() => { const d = new Date(Date.now() - (days - 1) * 24 * 3600 * 1000); return localParts(d).dateStr; })();
  const sessions = (await completedSince(req.params.patientId, days + 1))
    .filter((s) => toLocalDateStr(s.completedAt) >= startStr);
  res.status(200).json({ success: true, period, summary: summarise(sessions, days) });
});

// GET /api/activities/overview  (caregiver: last 7 days for every active patient)
export const getOverview = asyncHandler(async (req, res) => {
  const patients = await Patient.find({ caregiver: req.user._id, isActive: { $ne: false } }).populate('user', 'name');
  const startStr = localParts(new Date(Date.now() - 6 * 24 * 3600 * 1000)).dateStr;
  const out = [];
  for (const p of patients) {
    const sessions = (await completedSince(p._id, 8)).filter((s) => toLocalDateStr(s.completedAt) >= startStr);
    const { daily, recentActivity, ...totals } = summarise(sessions, 7);
    out.push({ patientId: p._id, name: p.user?.name, ...totals, lastPlayedAt: sessions[0]?.completedAt || null });
  }
  res.status(200).json({ success: true, count: out.length, patients: out });
});
