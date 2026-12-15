import { z } from 'zod';
import { fail } from './errorMiddleware.js';

export const id = z.string().regex(/^[a-f\d]{24}$/i).toLowerCase();
export const text = max => z.string().trim().min(1).max(max);
export const url = z.url({ protocol: /^https?$/ }).max(2048);
export const day = z.iso.date().transform(value => new Date(value));
export const today = () => new Date(new Date().toISOString().slice(0, 10));
export const patch = shape => z.strictObject(shape).partial().refine(data => Object.keys(data).length > 0);

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issue = result.error.issues[0];
      fail(400, (issue.path.join('.') || 'body') + ': ' + issue.message);
    }
    req.body = result.data;
    next();
  };
}

export function validateId(req, res, next, value, key) {
  req.params[key] = id.parse(value);
  next();
}
