import express from 'express';
import { getHistory, getSummary, getOverview } from '../controllers/activityController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/overview', allowRoles('caregiver'), getOverview);
router.get('/patient/:patientId', allowRoles('caregiver', 'patient'), getHistory);
router.get('/patient/:patientId/summary', allowRoles('caregiver', 'patient'), getSummary);

export default router;
