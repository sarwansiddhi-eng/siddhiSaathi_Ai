import Memory from '../models/Memory.js';
import GameSession from '../models/GameSession.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPatientAccess } from '../utils/patientAccess.js';
import { requireId } from '../utils/validators.js';
import { generateMemoryQuiz } from '../services/geminiService.js';
import { quizFeedback } from '../utils/feedback.js';

const LANGS = ['english', 'hindi'];
const TYPES = ['multiple_choice', 'true_false', 'recall'];
const norm = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?।,]+$/g, '');

// Recall answers are free text, so allow small differences (case, spacing, one containing the other).
const recallMatches = (given, correct) => {
  const a = norm(given), b = norm(correct);
  if (!a) return false;
  return a === b || (a.length >= 3 && (b.includes(a) || a.includes(b)));
};

// POST /api/memories/patient/:patientId/generate-quiz   (legacy path)
// POST /api/ai/quiz/patient/:patientId/generate
export const generateQuiz = asyncHandler(async (req, res) => {
  const language = req.body.language || 'english';
  const count = Number(req.body.numberOfQuestions ?? 5);
  const types = req.body.questionTypes ?? TYPES;
  if (!LANGS.includes(language)) throw new AppError('Language must be english or hindi.', 400);
  if (!Number.isInteger(count) || count < 1 || count > 10) throw new AppError('Question count must be between 1 and 10.', 400);
  if (!Array.isArray(types) || !types.length || types.some((t) => !TYPES.includes(t))) {
    throw new AppError(`questionTypes must be a list of: ${TYPES.join(', ')}.`, 400);
  }
  const { patient, isPatient } = await getPatientAccess(req.params.patientId, req.user);

  // Only caregiver-approved, active memories ever reach Gemini.
  const memories = await Memory.find({
    patient: patient._id, caregiver: patient.caregiver, approvalStatus: 'approved', isActive: true
  }).select('title description category people eventDate approvalStatus isActive');

  const insufficient = (message) => res.status(200).json({
    success: true, insufficientMemories: true, data: null, message
  });
  const msgs = {
    english: 'There are not enough approved memories to make a quiz yet. Ask your caregiver to add and approve a few more memories.',
    hindi: 'क्विज़ बनाने के लिए अभी पर्याप्त स्वीकृत यादें नहीं हैं। कृपया अपने देखभालकर्ता से कुछ और यादें जोड़ने और स्वीकृत करने के लिए कहें।'
  };
  if (!memories.length) return insufficient(msgs[language]);

  const quiz = await generateMemoryQuiz(memories, language, count, types);
  if (!quiz.length) return insufficient(msgs[language]);

  const session = await GameSession.create({
    patient: patient._id,
    gameType: 'memory_quiz',
    language,
    status: 'in_progress',
    questions: quiz.map((q) => ({ questionType: q.questionType, question: q.question, options: q.options, correctAnswer: q.correctAnswer })),
    totalQuestions: quiz.length
  });

  res.status(201).json({
    success: true,
    message: 'Memory quiz generated successfully.',
    data: {
      sessionId: session._id,
      gameType: session.gameType,
      language,
      totalQuestions: session.totalQuestions,
      generatedFor: isPatient ? 'patient' : 'caregiver',
      questions: session.questions.map((q, i) => ({ questionId: i, questionType: q.questionType, question: q.question, options: q.options }))
    }
  });
});

// POST /api/memories/quiz/:sessionId/submit   (legacy path)
// POST /api/ai/quiz/:sessionId/submit
export const submitQuiz = asyncHandler(async (req, res) => {
  requireId(req.params.sessionId, 'session ID');
  const { answers, duration = 0 } = req.body;
  if (!Array.isArray(answers) || !answers.length || answers.length > 50) throw new AppError('Answers must be a non-empty array.', 400);
  if (!Number.isInteger(duration) || duration < 0 || duration > 86400) throw new AppError('Invalid quiz duration.', 400);

  const session = await GameSession.findById(req.params.sessionId).select('+questions.correctAnswer');
  if (!session || session.gameType !== 'memory_quiz') throw new AppError('Quiz session not found.', 404);
  const { isPatient } = await getPatientAccess(session.patient.toString(), req.user).catch(() => {
    throw new AppError('Quiz session not found.', 404);
  });
  if (!isPatient) throw new AppError('Only the patient can submit their quiz answers.', 403);
  if (session.status === 'completed') throw new AppError('This quiz is already completed.', 409);

  const given = new Map();
  for (const a of answers) {
    if (!a || !Number.isInteger(a.questionId) || a.questionId < 0 || a.questionId >= session.questions.length ||
        typeof a.selectedAnswer !== 'string' || a.selectedAnswer.length > 200 || given.has(a.questionId)) {
      throw new AppError('Invalid or duplicate answer format.', 400);
    }
    given.set(a.questionId, a.selectedAnswer.trim());
  }

  let correct = 0, attempted = 0;
  session.questions.forEach((q, i) => {
    const sel = given.get(i) ?? '';
    q.selectedAnswer = sel;
    if (!sel) { q.isCorrect = false; return; } // skipped questions are allowed
    attempted++;
    if (q.questionType === 'recall') q.isCorrect = recallMatches(sel, q.correctAnswer);
    else {
      if (!q.options.includes(sel)) throw new AppError('An answer is not a valid option for its question.', 400);
      q.isCorrect = sel === q.correctAnswer;
    }
    if (q.isCorrect) correct++;
  });

  const percentage = Math.round((correct / session.totalQuestions) * 100);
  Object.assign(session, {
    questionsAttempted: attempted, correctAnswers: correct, score: percentage, duration,
    status: 'completed', completedAt: new Date(), feedback: quizFeedback(percentage, session.language)
  });
  await session.save();

  res.status(200).json({
    success: true,
    message: 'Quiz submitted successfully.',
    result: {
      sessionId: session._id,
      totalQuestions: session.totalQuestions,
      questionsAttempted: attempted,
      correctAnswers: correct,
      incorrectAnswers: attempted - correct,
      percentage,
      score: percentage,
      feedback: session.feedback,
      duration,
      completedAt: session.completedAt,
      review: session.questions.map((q, i) => ({
        questionId: i, question: q.question, selectedAnswer: q.selectedAnswer, correctAnswer: q.correctAnswer, isCorrect: q.isCorrect
      }))
    }
  });
});
