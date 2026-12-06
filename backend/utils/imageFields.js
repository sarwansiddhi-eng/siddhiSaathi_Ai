import AppError from './AppError.js';
import { imageFolderFor } from '../services/uploadService.js';

// Validates image fields on memories / timeline events. A publicId must live in the
// patient's own Cloudinary folder, so a caregiver cannot attach someone else's upload.
export const parseImageFields = (body, patientId) => {
  const out = {};
  if (body.imageUrl !== undefined) {
    if (typeof body.imageUrl !== 'string' || body.imageUrl.length > 1000) throw new AppError('Image URL is invalid.', 400);
    const url = body.imageUrl.trim();
    if (url && !/^https:\/\/[^\s]+$/i.test(url)) throw new AppError('Image URL must be a secure https link.', 400);
    out.imageUrl = url;
    if (!url) out.imagePublicId = '';
  }
  if (body.imagePublicId !== undefined) {
    if (typeof body.imagePublicId !== 'string') throw new AppError('Image public ID is invalid.', 400);
    const id = body.imagePublicId.trim();
    if (id && !id.startsWith(`${imageFolderFor(patientId)}/`)) {
      throw new AppError('Image does not belong to this patient.', 403);
    }
    out.imagePublicId = id;
  }
  return out;
};
