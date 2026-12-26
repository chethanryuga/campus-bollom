import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { safeUserSelect } from '../lib/userSelect.js';

export const ROLES = {
  ADMIN: 'ADMIN',
  FACULTY: 'FACULTY',
  STUDENT: 'STUDENT',
  COORDINATOR: 'COORDINATOR',
};

export const ALL_ROLES = Object.values(ROLES);

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        error: 'Authentication token is missing.',
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      return res.status(401).json({
        error: 'Invalid or expired session token. Please log in again.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: safeUserSelect,
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        error: 'Account not found or deactivated.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  const normalized = allowedRoles.map((r) => String(r).toUpperCase());
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required.',
      });
    }
    if (!normalized.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${normalized.join(' or ')}.`,
      });
    }
    next();
  };
}
