import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { ApiError } from '../utils/ApiError';
import { verifyToken } from '../utils/jwt';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: Types.ObjectId;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;

  if (!token) {
    return next(ApiError.unauthorized('Missing authentication token'));
  }

  try {
    const payload = verifyToken(token);
    req.userId = new Types.ObjectId(payload.userId);
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired token'));
  }
}
