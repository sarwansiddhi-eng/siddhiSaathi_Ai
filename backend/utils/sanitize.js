// Rejects request bodies that contain MongoDB operator keys ($...) or dotted keys,
// which are the basis of NoSQL operator injection. Express 5 makes req.query read-only,
// so only body is checked here; controllers coerce query values with String().
const hasBadKey = (value, depth = 0) => {
  if (depth > 8) return true;
  if (Array.isArray(value)) return value.some((v) => hasBadKey(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.keys(value).some((k) => k.startsWith('$') || k.includes('.') || k === '__proto__' || hasBadKey(value[k], depth + 1));
  }
  return false;
};

export const rejectMongoOperators = (req, res, next) => {
  if (hasBadKey(req.body)) {
    return res.status(400).json({ success: false, message: 'Request contains invalid characters in field names.' });
  }
  const q = req.query || {};
  for (const v of Object.values(q)) {
    if (typeof v !== 'string') {
      return res.status(400).json({ success: false, message: 'Invalid query parameters.' });
    }
  }
  next();
};
