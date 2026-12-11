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

function parseBearerToken(req: Request): string | null {
  const header = req.header('authorization');
  if (!header) {
    return null;
  }
  if (!header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or malformed authorization token.', 'UNAUTHENTICATED');
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new UnauthorizedError('Missing or malformed authorization token.', 'UNAUTHENTICATED');
  }
  return token;
}

function verifyToken(token: string): AuthenticatedUser {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;

    if (typeof payload.sub !== 'string' || !isValidRole(payload.role)) {
      throw new UnauthorizedError('Invalid authentication token.', 'UNAUTHENTICATED');
    }

    return {
      userId: payload.sub,
      role: payload.role,
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    throw new UnauthorizedError('Invalid or expired authentication token.', 'UNAUTHENTICATED');
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  try {
    const token = parseBearerToken(req);
    if (!token) {
      next(new UnauthorizedError('Missing or malformed authorization token.', 'UNAUTHENTICATED'));
      return;
    }
    req.user = verifyToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  try {
    const token = parseBearerToken(req);
    if (token) {
      req.user = verifyToken(token);
    }
    next();
  } catch (err) {
    next(err);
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
