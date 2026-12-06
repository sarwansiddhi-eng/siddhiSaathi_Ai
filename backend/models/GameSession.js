import mongoose from 'mongoose';

const gameSessionSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
  gameType: {
    type: String,
    enum: ['memory_quiz', 'picture_match', 'name_match', 'family_quiz', 'word_game'],
    required: true
  },
  language: { type: String, enum: ['english', 'hindi'], default: 'english' },
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  questions: [{
    questionType: { type: String, enum: ['multiple_choice', 'true_false', 'recall'], default: 'multiple_choice' },
    question: { type: String, required: true, trim: true },
    options: [{ type: String }],
    correctAnswer: { type: String, required: true, select: false },
    selectedAnswer: { type: String, default: '' },
    isCorrect: { type: Boolean, default: false }
  }],
  totalQuestions: { type: Number, default: 0, min: 0 },
  questionsAttempted: { type: Number, default: 0, min: 0 },
  correctAnswers: { type: Number, default: 0, min: 0 },
  score: { type: Number, default: 0, min: 0, max: 100 }, // percentage
  duration: { type: Number, default: 0, min: 0 },       // seconds
  feedback: { type: String, default: '' },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

gameSessionSchema.index({ patient: 1, createdAt: -1 });

export default mongoose.model('GameSession', gameSessionSchema);
