import express from 'express';
import {
  createReminder, getReminders, getTodayReminders, getDueReminders, updateReminder,
  toggleReminder, enableReminder, disableReminder, completeReminder, deleteReminder
} from '../controllers/reminderController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.get('/patient/:patientId', allowRoles('caregiver', 'patient'), getReminders);
router.get('/patient/:patientId/today', allowRoles('caregiver', 'patient'), getTodayReminders);
router.get('/patient/:patientId/due', allowRoles('caregiver', 'patient'), getDueReminders);

router.post('/', allowRoles('caregiver'), createReminder);
router.put('/:id', allowRoles('caregiver'), updateReminder);
router.patch('/:id/toggle', allowRoles('caregiver'), toggleReminder);
router.patch('/:id/enable', allowRoles('caregiver'), enableReminder);
router.patch('/:id/disable', allowRoles('caregiver'), disableReminder);
router.patch('/:id/complete', allowRoles('caregiver', 'patient'), completeReminder);
router.delete('/:id', allowRoles('caregiver'), deleteReminder);

export default router;
