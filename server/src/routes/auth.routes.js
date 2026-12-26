import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { safeUserSelect } from '../lib/userSelect.js';
import { ALL_ROLES, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema } from '../validators/auth.validators.js';

const router = Router();

// Public login endpoint
router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const userRecord = await prisma.user.findUnique({
      where: { email },
      select: {
        ...safeUserSelect,
        passwordHash: true,
      },
    });

    if (!userRecord || !userRecord.isActive) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    const passwordMatches = await bcrypt.compare(password, userRecord.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    const { passwordHash: _removed, ...user } = userRecord;

    const token = jwt.sign(
      {
        sub: user.id,
        role: user.role,
        regNo: user.regNo,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    res.json({
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
});

// Get current logged-in user (all authenticated roles)
router.get('/me', requireAuth, requireRole(...ALL_ROLES), (req, res) => {
  res.json({ user: req.user });
});

export default router;
