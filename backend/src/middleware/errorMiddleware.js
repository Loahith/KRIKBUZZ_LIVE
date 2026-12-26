import { env } from '../config/env.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'API endpoint not found.' });
}

export function errorHandler(error, _req, res, _next) {
  if (!env.isProduction) {
    console.error('[error]', error);
  } else {
    console.error('[error]', error.message);
  }

  if (error.name === 'ValidationError') {
    const firstMessage = Object.values(error.errors)[0]?.message;
    return res.status(400).json({
      message: firstMessage || 'Validation failed.',
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'An account with this email already exists.',
    });
  }

  const statusCode = error.statusCode || 500;
  return res.status(statusCode).json({
    message:
      statusCode >= 500
        ? 'Something went wrong. Please try again later.'
        : error.message,
  });
}
