import express from 'express';
import { createEvent, getTimeline, updateEvent, deleteEvent } from '../controllers/timelineController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/patient/:patientId', allowRoles('caregiver', 'patient'), getTimeline);
router.post('/', allowRoles('caregiver'), createEvent);
router.put('/:id', allowRoles('caregiver'), updateEvent);
router.delete('/:id', allowRoles('caregiver'), deleteEvent);

export default router;
