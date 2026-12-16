const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    errors = {};
    for (const [field, e] of Object.entries(err.errors)) {
      errors[field] = e.kind === 'Number' || e.name === 'CastError' ? `${e.path} must be a valid number` : e.message;
    }
    message = Object.values(errors)[0] || 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for "${err.path}".`;
  } else if (err.code === 11000) {
    status = 400;
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = field === 'email' ? 'An account with this email already exists.' : `Duplicate ${field}.`;
    errors = { [field]: message };
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON in the request body.';
  } else if (err.type === 'entity.too.large') {
    status = 400;
    message = 'Request body is too large.';
  }

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ->`, err);
    if (process.env.NODE_ENV === 'production') message = 'Something went wrong on the server.';
    else message = message || 'Something went wrong on the server.';
  }

  res.status(status).json({ message, ...(errors ? { errors } : {}) });
}

module.exports = { notFound, errorHandler };
