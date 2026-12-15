export function fail(status, message) {
  throw Object.assign(new Error(message), { status, publicMessage: message });
}

export function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(409).json({ success: false, message: 'Duplicate record' });
  const invalid = ['ValidationError', 'CastError', 'ZodError'].includes(error.name);
  const status = invalid ? 400 : error.status || 500;
  res.status(status).json({
    success: false,
    message: error.publicMessage || (status >= 500 ? 'Internal server error' : 'Invalid request')
  });
}
