import { Request, Response, NextFunction } from 'express';
import { AnyZodObject } from 'zod';
import { ValidationError } from '../utils/errors';

export const validate = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      req.body = parsed.body || req.body;
      req.query = parsed.query || req.query;
      req.params = parsed.params || req.params;
      return next();
    } catch (error: any) {
      const errorDetails = error.errors?.map((err: any) => ({
        field: err.path.filter((p: any) => p !== 'body' && p !== 'query' && p !== 'params').join('.'),
        message: err.message,
      })) || [];
      return next(new ValidationError(errorDetails, 'Validation failed'));
    }
  };
};
