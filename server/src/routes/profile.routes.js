import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { safeUserSelect } from '../lib/userSelect.js';
import { ALL_ROLES, ROLES, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { userIdParamSchema } from '../validators/auth.validators.js';

const router = Router();

// Own profile shortcut (all authenticated roles)
router.get('/me', requireAuth, requireRole(...ALL_ROLES), (req, res) => {
  res.json({ profile: req.user });
});

// View profile by userId — Rule 1 enforced: students can ONLY view their own profile
router.get(
  '/:userId',
  requireAuth,
  requireRole(...ALL_ROLES),
  validate(userIdParamSchema, 'params'),
  async (req, res, next) => {
    try {
      const { userId } = req.params;

      if (req.user.role === ROLES.STUDENT && userId !== req.user.id) {
        return res.status(403).json({
          error: 'Students are only permitted to view their own profile.',
        });
      }

      const profile = await prisma.user.findUnique({
        where: { id: userId },
        select: safeUserSelect,
      });

      if (!profile) {
        return res.status(404).json({
          error: 'User profile not found.',
        });
      }

      // Non-admin/non-coordinator faculty can view their own profile or student profiles
      if (
        req.user.role === ROLES.FACULTY &&
        userId !== req.user.id &&
        profile.role !== ROLES.STUDENT
      ) {
        return res.status(403).json({
          error: 'Faculty can only view their own profile or student profiles.',
        });
      }

      res.json({ profile });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
