import { env } from '../config/env.js';

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body',
      },
    });
  }

  if (err.message === 'CORS_ORIGIN_NOT_ALLOWED') {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Origin is not allowed by CORS policy',
      },
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message =
    statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected server error occurred'
      : err.message || 'An unexpected server error occurred';

  const payload = {
    success: false,
    error: {
      code,
      message,
    },
  };

  if (err.details) {
    payload.error.details = err.details;
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json(payload);
};
