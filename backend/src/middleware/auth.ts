import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser, UserRole } from '../domain/types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export function authenticate(_req: Request, _res: Response, next: NextFunction): void {
  next(new Error('Not implemented'));
}

export function requireRole(..._roles: UserRole[]) {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    next(new Error('Not implemented'));
  };
}
