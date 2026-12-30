import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/database';
import { getJwtSecret, JWT_ALGORITHM } from '../config/jwt';

export interface AuthUser {
  id: number;
  email: string;
  role: string;
}

export interface AuthRequest extends Request {
  userId?: number;
  userEmail?: string;
  user?: AuthUser;
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const token = authHeader.substring(7);

  let secret: string;
  try {
    secret = getJwtSecret();
  } catch (error) {
    console.error('JWT configuration error:', error);
    res.status(500).json({ error: 'Authentication service misconfigured' });
    return;
  }

  let decoded: { id?: unknown; email?: unknown };
  try {
    decoded = jwt.verify(token, secret, {
      algorithms: [JWT_ALGORITHM],
    }) as { id?: unknown; email?: unknown };
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }

  if (typeof decoded.id !== 'number' || !Number.isInteger(decoded.id)) {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }

  try {
    const result = await pool.query(
      'SELECT id, email, role FROM users WHERE id = $1',
      [decoded.id]
    );
    const user = result.rows[0];
    if (!user) {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }

    const role = typeof user.role === 'string' ? user.role : '';
    req.userId = user.id;
    req.userEmail = user.email;
    req.user = {
      id: user.id,
      email: user.email,
      role,
    };
    next();
  } catch (error) {
    console.error('Authentication database error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

export const requireRole = (...allowedRoles: string[]) => {
  const normalizedAllowed = allowedRoles.map((role) => role.toLowerCase());

  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const role = req.user?.role?.toLowerCase();
    if (!role || !normalizedAllowed.includes(role)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    next();
  };
};
