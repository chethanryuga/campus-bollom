import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { ALL_ROLES, ROLES, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Role-scoped Phase 1 dashboard summary
router.get('/', requireAuth, requireRole(...ALL_ROLES), async (req, res, next) => {
  try {
    const role = req.user.role;

    if (role === ROLES.ADMIN || role === ROLES.COORDINATOR) {
      const [departments, courses, semesters, classGroups, userCounts] = await Promise.all([
        prisma.department.count(),
        prisma.course.count(),
        prisma.semester.count(),
        prisma.classGroup.count(),
        prisma.user.groupBy({
          by: ['role'],
          _count: { _all: true },
        }),
      ]);

      const countsByRole = userCounts.reduce((acc, row) => {
        acc[row.role] = row._count._all;
        return acc;
      }, {});

      return res.json({
        role,
        scope: 'institution',
        summary: {
          departments,
          courses,
          semesters,
          classGroups,
          users: {
            ADMIN: countsByRole.ADMIN || 0,
            COORDINATOR: countsByRole.COORDINATOR || 0,
            FACULTY: countsByRole.FACULTY || 0,
            STUDENT: countsByRole.STUDENT || 0,
          },
        },
        phaseInfo: {
          currentPhase: 1,
          enabledModules: ['Authentication', 'Role-Based Access', 'Profiles'],
          upcomingModules: [
            'User Management & Faculty Mapping (Phase 2)',
            'Attendance Tracking (Phase 2)',
            'Assignments, Exams, Results, Fees & Timetable (Phase 3)',
            'FAQ Chatbot & Rule Verification Suite (Phase 4)',
          ],
        },
      });
    }

    if (role === ROLES.FACULTY) {
      const departmentStudents = req.user.department
        ? await prisma.user.count({
            where: {
              role: ROLES.STUDENT,
              departmentId: req.user.department.id,
            },
          })
        : 0;

      return res.json({
        role,
        scope: 'faculty',
        summary: {
          department: req.user.department?.name || 'Unassigned',
          departmentStudents,
          assignedSubjectsCount: 0,
        },
        phaseInfo: {
          currentPhase: 1,
          enabledModules: ['Authentication', 'Role-Based Access', 'Own Profile'],
          upcomingModules: [
            'Assigned Subjects & Attendance Marking (Phase 2)',
            'Assignments, Marks Entry & Timetable (Phase 3)',
            'FAQ Chatbot (Phase 4)',
          ],
        },
      });
    }

    // STUDENT sees strictly own summary
    return res.json({
      role,
      scope: 'self',
      summary: {
        regNo: req.user.regNo,
        department: req.user.department?.name || 'Unassigned',
        course: req.user.course?.name || 'Unassigned',
        semester: req.user.semester?.label || 'Unassigned',
        classGroup: req.user.classGroup?.name || 'Unassigned',
      },
      phaseInfo: {
        currentPhase: 1,
        enabledModules: ['Authentication', 'Role-Based Access', 'Own Profile'],
        upcomingModules: [
          'Own Attendance Percentage (Phase 2)',
          'Assignments, Results, Fees, Timetable & Exams (Phase 3)',
          'Personal FAQ Chatbot (Phase 4)',
        ],
      },
    });
  } catch (err) {
    next(err);
  }
});

// Admin-only endpoint (explicit role check — Rule 5)
router.get('/admin-overview', requireAuth, requireRole(ROLES.ADMIN), async (_req, res, next) => {
  try {
    const [departments, activeUsers] = await Promise.all([
      prisma.department.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          _count: { select: { courses: true, users: true } },
        },
        orderBy: { code: 'asc' },
      }),
      prisma.user.count({ where: { isActive: true } }),
    ]);

    res.json({
      activeUsers,
      departments,
    });
  } catch (err) {
    next(err);
  }
});

// Coordinator & Admin endpoint (explicit role check — Rule 5)
router.get(
  '/coordinator-overview',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.COORDINATOR),
  async (_req, res, next) => {
    try {
      const classGroups = await prisma.classGroup.findMany({
        select: {
          id: true,
          name: true,
          section: true,
          course: { select: { code: true, name: true } },
          semester: { select: { number: true, label: true } },
          _count: { select: { students: true } },
        },
        orderBy: { name: 'asc' },
      });

      res.json({ classGroups });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
