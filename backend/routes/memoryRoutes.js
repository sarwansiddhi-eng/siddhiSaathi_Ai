import express from 'express';
import {
  createMemory, getMemories, getApprovedMemories, getMemoryById,
  approveMemory, rejectMemory, updateMemory, deleteMemory
} from '../controllers/memoryController.js';
import { generateQuiz, submitQuiz } from '../controllers/gameController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
router.use(protect);

// Legacy quiz paths kept for compatibility (same handlers as /api/ai/quiz/...)
router.post('/patient/:patientId/generate-quiz', aiLimiter, allowRoles('caregiver', 'patient'), generateQuiz);
router.post('/quiz/:sessionId/submit', allowRoles('patient'), submitQuiz);

router.post('/', allowRoles('caregiver'), createMemory);
router.get('/patient/:patientId', allowRoles('caregiver', 'patient'), getMemories);
router.get('/patient/:patientId/approved', allowRoles('caregiver', 'patient'), getApprovedMemories);
router.get('/:id', allowRoles('caregiver', 'patient'), getMemoryById);
router.patch('/:id/approve', allowRoles('caregiver'), approveMemory);
router.patch('/:id/reject', allowRoles('caregiver'), rejectMemory);
router.put('/:id', allowRoles('caregiver'), updateMemory);
router.delete('/:id', allowRoles('caregiver'), deleteMemory);

export default router;
