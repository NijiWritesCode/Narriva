import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export const validateRequest = ({ body, query, params } = {}) => {
  return (req, _res, next) => {
    try {
      if (body) {
        req.body = body.parse(req.body);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      if (params) {
        req.params = params.parse(req.params);
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }));
        return next(new AppError('Invalid request data', 400, 'VALIDATION_ERROR', formattedErrors));
      }
      next(error);
    }
  };
};
