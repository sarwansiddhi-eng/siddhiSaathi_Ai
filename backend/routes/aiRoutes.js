import express from 'express';
import { chat } from '../controllers/aiController.js';
import { generateQuiz, submitQuiz } from '../controllers/gameController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
router.use(protect);

router.post('/chat', aiLimiter, allowRoles('patient', 'caregiver'), chat);
router.post('/quiz/patient/:patientId/generate', aiLimiter, allowRoles('patient', 'caregiver'), generateQuiz);
router.post('/quiz/:sessionId/submit', allowRoles('patient'), submitQuiz);

export default router;
