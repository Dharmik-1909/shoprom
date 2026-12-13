exports.notFound = (req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
exports.errorHandler = (err, req, res, _next) => {
  let status = err.status || 500, message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid identifier'; }
  else if (err.code === 11000) { status = 409; message = `Duplicate value for ${Object.keys(err.keyPattern || {}).join(', ') || 'field'}`; }
  else if (err.name === 'MulterError') { status = 400; }
  if (status >= 500) { console.error(err.message); if (process.env.NODE_ENV === 'production') message = 'Something went wrong'; }
  res.status(status).json({ success: false, message });
};
