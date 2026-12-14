function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  // Handle PostgreSQL constraint errors cleanly
  if (err.code === '23505') {
    const detail = err.detail || '';
    let message = 'A record with this value already exists.';
    if (detail.includes('email')) {
      message = 'An account or store with this email already exists.';
    } else if (detail.includes('unique_user_store_rating')) {
      message = 'You have already submitted a rating for this store.';
    } else if (detail.includes('owner_id')) {
      message = 'This store owner is already assigned to another store.';
    }
    return res.status(409).json({ success: false, message });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced record does not exist.',
    });
  }

  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Submitted data violates field constraints.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error.' : err.message;

  if (statusCode === 500) {
    console.error('Unhandled server error:', err);
  }

  const response = {
    success: false,
    message,
  };

  if (err.errors) {
    response.errors = err.errors;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
