import express from 'express';
import { createAlert, getMyAlerts, getAlerts, getAlertById, acknowledgeAlert, resolveAlert } from '../controllers/emergencyController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { emergencyLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
router.use(protect);

router.post('/', emergencyLimiter, allowRoles('patient'), createAlert);
router.get('/mine', allowRoles('patient'), getMyAlerts);
router.get('/', allowRoles('caregiver'), getAlerts);
router.get('/:id', allowRoles('caregiver'), getAlertById);
router.patch('/:id/acknowledge', allowRoles('caregiver'), acknowledgeAlert);
router.patch('/:id/resolve', allowRoles('caregiver'), resolveAlert);

export default router;
