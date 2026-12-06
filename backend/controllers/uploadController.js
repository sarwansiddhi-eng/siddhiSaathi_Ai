import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { requireCaregiverOf } from '../utils/patientAccess.js';
import { looksLikeImage } from '../middleware/uploadMiddleware.js';
import { uploadImageBuffer, deleteImage, imageFolderFor } from '../services/uploadService.js';

// POST /api/uploads/image  (multipart/form-data: image=<file>, patientId=<id>)  caregiver only
export const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please attach an image in the "image" field.', 400);
  const patientId = req.body.patientId;
  if (typeof patientId !== 'string') throw new AppError('patientId is required.', 400);
  await requireCaregiverOf(patientId, req.user);
  if (!looksLikeImage(req.file.buffer)) throw new AppError('File is not a valid JPG, PNG or WEBP image.', 400);

  const image = await uploadImageBuffer(req.file.buffer, patientId);
  res.status(201).json({
    success: true,
    message: 'Image uploaded. Pass imageUrl and imagePublicId when creating or updating a memory or timeline event.',
    image
  });
});

// DELETE /api/uploads/image  body: { patientId, publicId }  caregiver only
export const deletePhoto = asyncHandler(async (req, res) => {
  const { patientId, publicId } = req.body;
  if (typeof patientId !== 'string' || typeof publicId !== 'string') throw new AppError('patientId and publicId are required.', 400);
  await requireCaregiverOf(patientId, req.user);
  if (!publicId.startsWith(`${imageFolderFor(patientId)}/`)) throw new AppError('Image does not belong to this patient.', 403);
  const ok = await deleteImage(publicId);
  if (!ok) throw new AppError('Image could not be deleted. Please try again.', 502);
  res.status(200).json({ success: true, message: 'Image deleted.' });
});
