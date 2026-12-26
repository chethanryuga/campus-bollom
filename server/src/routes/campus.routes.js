import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { ALL_ROLES, ROLES, requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getScopedCampusData } from '../lib/scopedData.js';
import { calculateAttendancePercentage, parseAttendanceStatusInput } from '../lib/attendance.js';
import { answerCampusQuestion, assistantMode } from '../lib/chatbot.js';
import {
  assignmentSchema,
  attendanceBatchSchema,
  chatSchema,
  classGroupSchema,
  courseSchema,
  createUserSchema,
  departmentSchema,
  examSchema,
  feeSchema,
  idParamSchema,
  paymentSchema,
  publishExamSchema,
  resultsBatchSchema,
  semesterSchema,
  subjectSchema,
  submissionSchema,
  timetableSchema,
} from '../validators/campus.validators.js';

const router = Router();

async function assertSubjectAccess(user, subjectId, write = false) {
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    include: {
      classGroup: {
        include: {
          course: { select: { departmentId: true } },
        },
      },
    },
  });

  if (!subject) {
    const err = new Error('Subject not found.');
    err.status = 404;
    throw err;
  }

  const allowed =
    user.role === ROLES.ADMIN ||
    (user.role === ROLES.FACULTY && subject.facultyId === user.id) ||
    (!write && user.role === ROLES.STUDENT && user.classGroup?.id === subject.classGroupId) ||
    (!write &&
      user.role === ROLES.COORDINATOR &&
      user.department?.id === subject.classGroup.course.departmentId);

  if (!allowed) {
    const err = new Error('You do not have access to this subject.');
    err.status = 403;
    throw err;
  }

  return subject;
}

async function assertStudentInClass(studentId, classGroupId) {
  const student = await prisma.user.findFirst({
    where: {
      id: studentId,
      role: ROLES.STUDENT,
      classGroupId,
      isActive: true,
    },
    select: { id: true },
  });
  if (!student) {
    const err = new Error('Student does not belong to this class.');
    err.status = 403;
    throw err;
  }
  return student.id;
}

// ---------------------------------------------------------------------------
// Scoped workspace snapshot (all authenticated roles)
// ---------------------------------------------------------------------------
router.get('/data', requireAuth, requireRole(...ALL_ROLES), async (req, res, next) => {
  try {
    const payload = await getScopedCampusData(req.user);
    res.json({ ...payload, assistant: assistantMode() });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Departments (ADMIN write/delete)
// ---------------------------------------------------------------------------
router.post(
  '/departments',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(departmentSchema),
  async (req, res, next) => {
    try {
      const dept = await prisma.department.create({ data: req.body });
      res.status(201).json({ ok: true, department: dept });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/departments/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.department.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Courses (ADMIN write/delete)
// ---------------------------------------------------------------------------
router.post(
  '/courses',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(courseSchema),
  async (req, res, next) => {
    try {
      const course = await prisma.course.create({ data: req.body });
      res.status(201).json({ ok: true, course });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/courses/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.course.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Semesters (ADMIN write/delete)
// ---------------------------------------------------------------------------
router.post(
  '/semesters',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(semesterSchema),
  async (req, res, next) => {
    try {
      const semester = await prisma.semester.create({ data: req.body });
      res.status(201).json({ ok: true, semester });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/semesters/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.semester.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Class Groups (ADMIN write/delete)
// ---------------------------------------------------------------------------
router.post(
  '/classes',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(classGroupSchema),
  async (req, res, next) => {
    try {
      const classGroup = await prisma.classGroup.create({ data: req.body });
      res.status(201).json({ ok: true, classGroup });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/classes/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.classGroup.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Users (ADMIN write/delete)
// ---------------------------------------------------------------------------
router.post(
  '/users',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(createUserSchema),
  async (req, res, next) => {
    try {
      const {
        fullName,
        email,
        regNo,
        password,
        role,
        phone,
        departmentId,
        classGroupId,
        courseId,
        semesterId,
      } = req.body;

      let resolvedCourseId = courseId || null;
      let resolvedSemesterId = semesterId || null;
      let resolvedDeptId = departmentId || null;
      let resolvedClassId = null;

      if (role === ROLES.STUDENT) {
        if (!classGroupId) {
          return res.status(400).json({ error: 'Students must be assigned to a class group.' });
        }
        const classGroup = await prisma.classGroup.findUnique({
          where: { id: classGroupId },
          include: { course: { select: { id: true, departmentId: true } } },
        });
        if (!classGroup) {
          return res.status(400).json({ error: 'Selected class group was not found.' });
        }
        if (resolvedDeptId && classGroup.course.departmentId !== resolvedDeptId) {
          return res.status(400).json({ error: 'Class group and department must match.' });
        }
        resolvedDeptId = classGroup.course.departmentId;
        resolvedCourseId = classGroup.course.id;
        resolvedSemesterId = classGroup.semesterId;
        resolvedClassId = classGroup.id;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          fullName,
          email,
          regNo,
          passwordHash,
          role,
          phone: phone || null,
          departmentId: resolvedDeptId,
          courseId: resolvedCourseId,
          semesterId: resolvedSemesterId,
          classGroupId: resolvedClassId,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          regNo: true,
          role: true,
        },
      });

      res.status(201).json({ ok: true, user });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/users/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      if (req.params.id === req.user.id) {
        return res.status(400).json({ error: 'You cannot delete your own active admin account.' });
      }
      await prisma.user.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Subjects & Faculty Mapping — Rule 4 (ADMIN only)
// ---------------------------------------------------------------------------
router.post(
  '/subjects',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(subjectSchema),
  async (req, res, next) => {
    try {
      const { id, name, code, classGroupId, facultyId } = req.body;

      const faculty = await prisma.user.findFirst({
        where: { id: facultyId, role: ROLES.FACULTY, isActive: true },
        select: { id: true, departmentId: true },
      });
      if (!faculty) {
        return res.status(400).json({ error: 'Choose a valid faculty member.' });
      }

      if (id) {
        const existing = await prisma.subject.findUnique({
          where: { id },
          include: {
            classGroup: { include: { course: { select: { departmentId: true } } } },
          },
        });
        if (!existing) {
          return res.status(404).json({ error: 'Subject not found.' });
        }
        if (existing.classGroup.course.departmentId !== faculty.departmentId) {
          return res.status(400).json({ error: 'Choose a faculty member in the same department.' });
        }
        const updated = await prisma.subject.update({
          where: { id },
          data: { facultyId },
        });
        return res.status(201).json({ ok: true, subject: updated });
      }

      if (!name || !code || !classGroupId) {
        return res.status(400).json({ error: 'Subject name, code, and class group are required.' });
      }

      const classGroup = await prisma.classGroup.findUnique({
        where: { id: classGroupId },
        include: { course: { select: { departmentId: true } } },
      });
      if (!classGroup) {
        return res.status(400).json({ error: 'Class group not found.' });
      }
      if (classGroup.course.departmentId !== faculty.departmentId) {
        return res.status(400).json({ error: 'Choose a faculty member in the same department.' });
      }

      const subject = await prisma.subject.create({
        data: { name, code, classGroupId, facultyId },
      });
      res.status(201).json({ ok: true, subject });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/subjects/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.subject.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Timetable — Rule 4 (ADMIN only, conflict-checked)
// ---------------------------------------------------------------------------
router.post(
  '/timetable',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(timetableSchema),
  async (req, res, next) => {
    try {
      const { id, subjectId, day, startTime, endTime, room } = req.body;
      const subject = await assertSubjectAccess(req.user, subjectId, true);

      const candidateSlots = await prisma.timetableSlot.findMany({
        where: {
          day,
          startTime: { lt: endTime },
          endTime: { gt: startTime },
          ...(id ? { id: { not: id } } : {}),
        },
        include: {
          subject: { select: { classGroupId: true, facultyId: true } },
        },
      });

      const conflict = candidateSlots.find(
        (slot) =>
          slot.subject.classGroupId === subject.classGroupId ||
          slot.subject.facultyId === subject.facultyId ||
          slot.room.toLowerCase() === room.toLowerCase()
      );

      if (conflict) {
        return res.status(400).json({
          error: 'This slot conflicts with an existing class, faculty member, or room.',
        });
      }

      if (id) {
        const updated = await prisma.timetableSlot.update({
          where: { id },
          data: { subjectId, day, startTime, endTime, room },
        });
        return res.status(201).json({ ok: true, slot: updated });
      }

      const created = await prisma.timetableSlot.create({
        data: { subjectId, day, startTime, endTime, room },
      });
      res.status(201).json({ ok: true, slot: created });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/timetable/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.timetableSlot.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Attendance — Rule 2 (faculty assigned only) & Rule 3 (safe zero-class %)
// ---------------------------------------------------------------------------
router.get(
  '/attendance/percentage',
  requireAuth,
  requireRole(...ALL_ROLES),
  async (req, res, next) => {
    try {
      const subjectId = typeof req.query.subjectId === 'string' ? req.query.subjectId : undefined;
      let studentId = typeof req.query.studentId === 'string' ? req.query.studentId : undefined;

      if (req.user.role === ROLES.STUDENT) {
        if (studentId && studentId !== req.user.id) {
          return res.status(403).json({
            error: 'Students can only view their own attendance.',
          });
        }
        studentId = req.user.id;
      }

      if (subjectId) {
        await assertSubjectAccess(req.user, subjectId, false);
      }

      const where = {
        ...(subjectId ? { subjectId } : {}),
        ...(studentId ? { studentId } : {}),
      };

      const records = await prisma.attendanceRecord.findMany({ where, select: { status: true } });
      const percentage = calculateAttendancePercentage(records);

      res.json({
        conducted: records.length,
        present: records.filter((r) => r.status === 'PRESENT').length,
        late: records.filter((r) => r.status === 'LATE').length,
        absent: records.filter((r) => r.status === 'ABSENT').length,
        percentage,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/attendance',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(attendanceBatchSchema),
  async (req, res, next) => {
    try {
      const { subjectId, date, records } = req.body;
      const subject = await assertSubjectAccess(req.user, subjectId, true);

      const todayStr = new Date().toISOString().slice(0, 10);
      if (date > todayStr) {
        return res.status(400).json({ error: 'Attendance cannot be marked for future dates.' });
      }

      const uniqueIds = new Set();
      const normalized = [];
      for (const rec of records) {
        if (uniqueIds.has(rec.studentId)) {
          return res.status(400).json({ error: 'Duplicate student IDs in attendance batch.' });
        }
        uniqueIds.add(rec.studentId);
        await assertStudentInClass(rec.studentId, subject.classGroupId);
        const status = parseAttendanceStatusInput(rec.status);
        if (!status) {
          return res.status(400).json({ error: 'Invalid attendance status.' });
        }
        normalized.push({ studentId: rec.studentId, status });
      }

      await prisma.$transaction(
        normalized.map((rec) =>
          prisma.attendanceRecord.upsert({
            where: {
              subjectId_studentId_date: {
                subjectId: subject.id,
                studentId: rec.studentId,
                date,
              },
            },
            update: { status: rec.status },
            create: {
              subjectId: subject.id,
              studentId: rec.studentId,
              date,
              status: rec.status,
            },
          })
        )
      );

      res.status(201).json({ ok: true, count: normalized.length });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Assignments & Submissions
// ---------------------------------------------------------------------------
router.post(
  '/assignments',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(assignmentSchema),
  async (req, res, next) => {
    try {
      await assertSubjectAccess(req.user, req.body.subjectId, true);
      const assignment = await prisma.assignment.create({ data: req.body });
      res.status(201).json({ ok: true, assignment });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/assignments/:id',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      const assignment = await prisma.assignment.findUnique({ where: { id: req.params.id } });
      if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
      await assertSubjectAccess(req.user, assignment.subjectId, true);
      await prisma.assignment.delete({ where: { id: assignment.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/submissions',
  requireAuth,
  requireRole(ROLES.STUDENT),
  validate(submissionSchema),
  async (req, res, next) => {
    try {
      const { assignmentId, link } = req.body;
      const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
      if (!assignment) return res.status(404).json({ error: 'Assignment not found.' });
      await assertSubjectAccess(req.user, assignment.subjectId, false);

      const submission = await prisma.submission.upsert({
        where: {
          assignmentId_studentId: {
            assignmentId,
            studentId: req.user.id,
          },
        },
        update: { link, submittedAt: new Date() },
        create: { assignmentId, studentId: req.user.id, link },
      });
      res.status(201).json({ ok: true, submission });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Fees & Simulated Payments (ADMIN writes; no real payments)
// ---------------------------------------------------------------------------
router.post(
  '/fees',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(feeSchema),
  async (req, res, next) => {
    try {
      const { studentId, head, dueAmount, paidAmount, dueDate, receipt } = req.body;
      const student = await prisma.user.findFirst({
        where: { id: studentId, role: ROLES.STUDENT, isActive: true },
        select: { id: true },
      });
      if (!student) return res.status(400).json({ error: 'Choose a valid student.' });
      if (paidAmount > 0 && !receipt) {
        return res.status(400).json({ error: 'Receipt reference is required when paid amount > 0.' });
      }
      const fee = await prisma.feeRecord.create({
        data: { studentId, head, dueAmount, paidAmount, dueDate, receipt: paidAmount > 0 ? receipt : '' },
      });
      res.status(201).json({ ok: true, fee });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/payments',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(paymentSchema),
  async (req, res, next) => {
    try {
      const { feeId, amount, receipt } = req.body;
      const fee = await prisma.feeRecord.findUnique({ where: { id: feeId } });
      if (!fee) return res.status(404).json({ error: 'Fee record not found.' });

      const remaining = Math.round((fee.dueAmount - fee.paidAmount) * 100) / 100;
      if (amount > remaining) {
        return res.status(400).json({
          error: `Payment exceeds remaining balance (₹${remaining.toLocaleString('en-IN')}).`,
        });
      }

      const updated = await prisma.feeRecord.update({
        where: { id: fee.id },
        data: {
          paidAmount: Math.round((fee.paidAmount + amount) * 100) / 100,
          receipt,
        },
      });
      res.status(201).json({ ok: true, fee: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/fees/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      await prisma.feeRecord.delete({ where: { id: req.params.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// Exams, Marks Entry & Publish Lock
// ---------------------------------------------------------------------------
router.post(
  '/exams',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(examSchema),
  async (req, res, next) => {
    try {
      await assertSubjectAccess(req.user, req.body.subjectId, true);
      const exam = await prisma.exam.create({ data: req.body });
      res.status(201).json({ ok: true, exam });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/exams/:id',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(idParamSchema, 'params'),
  async (req, res, next) => {
    try {
      const exam = await prisma.exam.findUnique({ where: { id: req.params.id } });
      if (!exam) return res.status(404).json({ error: 'Exam not found.' });
      await assertSubjectAccess(req.user, exam.subjectId, true);
      if (exam.published && req.user.role !== ROLES.ADMIN) {
        return res.status(400).json({ error: 'Published exams are locked and cannot be deleted by faculty.' });
      }
      await prisma.exam.delete({ where: { id: exam.id } });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/results',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(resultsBatchSchema),
  async (req, res, next) => {
    try {
      const { examId, records } = req.body;
      const exam = await prisma.exam.findUnique({ where: { id: examId } });
      if (!exam) return res.status(404).json({ error: 'Exam not found.' });
      const subject = await assertSubjectAccess(req.user, exam.subjectId, true);

      if (exam.published) {
        return res.status(400).json({ error: 'Published results are locked.' });
      }

      const uniqueIds = new Set();
      for (const rec of records) {
        if (uniqueIds.has(rec.studentId)) {
          return res.status(400).json({ error: 'Duplicate student IDs in marks submission.' });
        }
        uniqueIds.add(rec.studentId);
        await assertStudentInClass(rec.studentId, subject.classGroupId);
        if (rec.marks > exam.maxMarks) {
          return res.status(400).json({
            error: `Marks (${rec.marks}) cannot exceed maximum marks (${exam.maxMarks}).`,
          });
        }
      }

      await prisma.$transaction(
        records.map((rec) =>
          prisma.result.upsert({
            where: {
              examId_studentId: {
                examId: exam.id,
                studentId: rec.studentId,
              },
            },
            update: { marks: rec.marks },
            create: { examId: exam.id, studentId: rec.studentId, marks: rec.marks },
          })
        )
      );

      res.status(201).json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/publish',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.FACULTY),
  validate(publishExamSchema),
  async (req, res, next) => {
    try {
      const exam = await prisma.exam.findUnique({ where: { id: req.body.examId } });
      if (!exam) return res.status(404).json({ error: 'Exam not found.' });
      const subject = await assertSubjectAccess(req.user, exam.subjectId, true);

      const [totalStudents, markedCount] = await Promise.all([
        prisma.user.count({
          where: { role: ROLES.STUDENT, classGroupId: subject.classGroupId, isActive: true },
        }),
        prisma.result.count({ where: { examId: exam.id } }),
      ]);

      if (totalStudents === 0 || markedCount < totalStudents) {
        return res.status(400).json({
          error: `Enter marks for every student (${markedCount}/${totalStudents}) before publishing.`,
        });
      }

      await prisma.exam.update({
        where: { id: exam.id },
        data: { published: true },
      });

      res.status(201).json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// ---------------------------------------------------------------------------
// FAQ Chatbot V2 — Offline intelligence + optional Gemini/OpenAI (rate-limited)
// ---------------------------------------------------------------------------
const chatLimits = new Map();

router.post(
  '/chat',
  requireAuth,
  requireRole(...ALL_ROLES),
  validate(chatSchema),
  async (req, res, next) => {
    try {
      const now = Date.now();
      const entry = chatLimits.get(req.user.id) || { n: 0, time: now };
      if (now - entry.time > 60000) {
        entry.n = 0;
        entry.time = now;
      }
      if (entry.n >= 20) {
        return res.status(429).json({
          error: 'Please wait a minute before asking more questions.',
        });
      }
      entry.n += 1;
      chatLimits.set(req.user.id, entry);

      const scopedData = await getScopedCampusData(req.user);
      const reply = await answerCampusQuestion(req.body.question, scopedData, req.body.history);
      res.json(reply);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
