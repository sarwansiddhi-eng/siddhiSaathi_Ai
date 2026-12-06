import express from 'express';
import {
  createPatient, getMyPatients, getMyPatientRecord, updateMyPreferences,
  getPatientProfile, updatePatientProfile, resetPatientPassword, deactivatePatient, reactivatePatient
} from '../controllers/patientController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect);

router.post('/', allowRoles('caregiver'), createPatient);
router.get('/', allowRoles('caregiver'), getMyPatients);
router.get('/my-patients', allowRoles('caregiver'), getMyPatients);

// Patient's own record (must be declared before "/:id")
router.get('/me', allowRoles('patient'), getMyPatientRecord);
router.put('/me/preferences', allowRoles('patient'), updateMyPreferences);

router.get('/:id', allowRoles('caregiver', 'patient'), getPatientProfile);
router.put('/:id', allowRoles('caregiver'), updatePatientProfile);
router.put('/:id/password', allowRoles('caregiver'), resetPatientPassword);
router.patch('/:id/reactivate', allowRoles('caregiver'), reactivatePatient);
router.delete('/:id', allowRoles('caregiver'), deactivatePatient);

export default router;
