import multer from 'multer';
import AppError from '../utils/AppError.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

// Files are kept in memory (never written to disk) and streamed to Cloudinary.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new AppError('Only JPG, PNG or WEBP images are allowed.', 400))
}).single('image');

// The declared MIME type can be faked, so check the file's real signature too.
export const looksLikeImage = (buf) => {
  if (!buf || buf.length < 12) return false;
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return jpeg || png || webp;
};
