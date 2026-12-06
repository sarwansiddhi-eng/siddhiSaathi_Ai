import express from 'express';
import { uploadPhoto, deletePhoto } from '../controllers/uploadController.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();
router.use(protect, allowRoles('caregiver'), uploadLimiter);

router.post('/image', uploadImage, uploadPhoto);
router.delete('/image', deletePhoto);

export default router;
