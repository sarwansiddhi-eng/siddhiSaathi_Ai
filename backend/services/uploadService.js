import cloudinary, { configureCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import AppError from '../utils/AppError.js';

export const imageFolderFor = (patientId) => `siddhisaathi/patients/${patientId}`;

export const uploadImageBuffer = (buffer, patientId) => {
  if (!isCloudinaryConfigured()) throw new AppError('Image upload is not configured on this server.', 503);
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: imageFolderFor(patientId), resource_type: 'image', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'] },
      (error, result) => {
        if (error || !result) {
          const uploadError = error?.error || error;
          console.error('Cloudinary upload failed:', uploadError?.http_code || 'unknown', uploadError?.message || 'Unknown error');
          const message = uploadError?.http_code === 403
            ? 'Cloudinary rejected the upload. Check that the API key has create/upload permission.'
            : 'Image upload failed. Please try again.';
          return reject(new AppError(message, 502));
        }
        resolve({ url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height, format: result.format, bytes: result.bytes });
      }
    );
    stream.end(buffer);
  });
};

export const deleteImage = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return false;
  configureCloudinary();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return true;
  } catch (e) {
    console.error('Cloudinary delete failed:', e.message);
    return false;
  }
};
