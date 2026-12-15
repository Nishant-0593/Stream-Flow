

import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';

type ValidationSource = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, source: ValidationSource = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      
      next(result.error);
      return;
    }

    
    (req as any)[source] = result.data;
    next();
  };
}
