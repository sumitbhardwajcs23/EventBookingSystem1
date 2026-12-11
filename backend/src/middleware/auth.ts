import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { ForbiddenError, UnauthorizedError } from '../domain/errors';
import type { AuthenticatedUser, UserRole } from '../domain/types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

function isValidRole(role: unknown): role is UserRole {
  return role === 'USER' || role === 'ADMIN';
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.header('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or malformed authorization token.', 'UNAUTHENTICATED'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(new UnauthorizedError('Missing or malformed authorization token.', 'UNAUTHENTICATED'));
    return;
  }

  try {
    const payload = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;

    if (typeof payload.sub !== 'string' || !isValidRole(payload.role)) {
      next(new UnauthorizedError('Invalid authentication token.', 'UNAUTHENTICATED'));
      return;
    }

    req.user = {
      userId: payload.sub,
      role: payload.role,
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired authentication token.', 'UNAUTHENTICATED'));
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required.', 'UNAUTHENTICATED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions for this action.', 'FORBIDDEN'));
      return;
    }

    next();
  };
}
