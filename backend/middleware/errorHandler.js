const isProd = () => process.env.NODE_ENV === 'production';

export const notFound = (req, res) => res.status(404).json({ success: false, message: 'API route not found.' });

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    status = 400; message = 'Invalid ID or value format.';
  } else if (err.code === 11000) {
    status = 409; message = 'A record with this value already exists.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Request body is not valid JSON.';
  } else if (err.type === 'entity.too.large') {
    status = 413; message = 'Request body is too large.';
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large. Maximum size is 5 MB.' : 'Invalid file upload.';
  } else if (!err.isOperational && status >= 500) {
    message = 'Something went wrong. Please try again.';
  } else if (!err.isOperational && !err.expose && status < 500) {
    message = 'Request could not be processed.';
  }

  if (status >= 500) console.error('API error:', err.stack || err.message);
  const body = { success: false, message };
  if (err.extra && Object.keys(err.extra).length) Object.assign(body, err.extra);
  if (!isProd() && status >= 500) body.debug = err.message;
  res.status(status).json(body);
};
