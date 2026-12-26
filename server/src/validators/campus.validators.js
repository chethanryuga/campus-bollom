import { z } from 'zod';

const isoDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format.')
  .refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v, {
    message: 'Enter a valid calendar date.',
  });

const timeHHMM = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM format.');

export const idParamSchema = z.object({
  id: z.string().trim().min(1, 'Valid ID is required.'),
});

export const departmentSchema = z.object({
  code: z.string().trim().min(2).max(16).toUpperCase(),
  name: z.string().trim().min(2).max(120),
});

export const courseSchema = z.object({
  code: z.string().trim().min(2).max(20).toUpperCase(),
  name: z.string().trim().min(2).max(120),
  departmentId: z.string().trim().min(1),
  durationYrs: z.coerce.number().int().min(1).max(6).default(4),
});

export const semesterSchema = z.object({
  number: z.coerce.number().int().min(1).max(12),
  label: z.string().trim().min(2).max(40),
  isActive: z.coerce.boolean().optional().default(true),
});

export const classGroupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  section: z.string().trim().min(1).max(10).toUpperCase(),
  courseId: z.string().trim().min(1),
  semesterId: z.string().trim().min(1),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  regNo: z.string().trim().min(2).max(40),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(200),
  role: z.enum(['STUDENT', 'FACULTY', 'COORDINATOR', 'ADMIN']),
  phone: z.string().trim().max(24).optional().nullable(),
  departmentId: z.string().trim().min(1).optional().nullable(),
  courseId: z.string().trim().optional().nullable(),
  semesterId: z.string().trim().optional().nullable(),
  classGroupId: z.string().trim().optional().nullable(),
});

export const subjectSchema = z.object({
  id: z.string().trim().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  code: z.string().trim().min(2).max(20).toUpperCase().optional(),
  classGroupId: z.string().trim().optional(),
  facultyId: z.string().trim().min(1),
});

export const timetableSchema = z
  .object({
    id: z.string().trim().optional(),
    subjectId: z.string().trim().min(1),
    day: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
    startTime: timeHHMM,
    endTime: timeHHMM,
    room: z.string().trim().min(1).max(60),
  })
  .refine((d) => d.startTime < d.endTime, {
    message: 'End time must be after start time.',
    path: ['endTime'],
  });

export const attendanceBatchSchema = z.object({
  subjectId: z.string().trim().min(1),
  date: isoDate,
  records: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'Present', 'Absent', 'Late']),
      })
    )
    .min(1, 'Select at least one student.')
    .max(500),
});

export const assignmentSchema = z.object({
  subjectId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().min(2).max(2000),
  dueDate: isoDate,
});

export const submissionSchema = z.object({
  assignmentId: z.string().trim().min(1),
  link: z
    .string()
    .trim()
    .max(1000)
    .refine(
      (val) => {
        try {
          const u = new URL(val);
          return u.protocol === 'https:' || u.protocol === 'http:';
        } catch {
          return false;
        }
      },
      { message: 'Only valid HTTP or HTTPS links are allowed.' }
    ),
});

export const feeSchema = z
  .object({
    studentId: z.string().trim().min(1),
    head: z.string().trim().min(2).max(120),
    dueAmount: z.coerce.number().positive('Amount due must be greater than 0.').max(1e9),
    paidAmount: z.coerce.number().min(0).max(1e9).default(0),
    dueDate: isoDate,
    receipt: z.string().trim().max(80).optional().default(''),
  })
  .refine((d) => d.paidAmount <= d.dueAmount, {
    message: 'Paid amount cannot exceed amount due.',
    path: ['paidAmount'],
  });

export const paymentSchema = z.object({
  feeId: z.string().trim().min(1),
  amount: z.coerce.number().positive('Payment amount must be greater than 0.').max(1e9),
  receipt: z.string().trim().min(1, 'Receipt reference is required.').max(80),
});

export const examSchema = z.object({
  subjectId: z.string().trim().min(1),
  title: z.string().trim().min(2).max(150),
  date: isoDate,
  maxMarks: z.coerce.number().min(1).max(1000),
});

export const resultsBatchSchema = z.object({
  examId: z.string().trim().min(1),
  records: z
    .array(
      z.object({
        studentId: z.string().trim().min(1),
        marks: z.coerce.number().min(0),
      })
    )
    .min(1)
    .max(500),
});

export const publishExamSchema = z.object({
  examId: z.string().trim().min(1),
});

export const chatSchema = z.object({
  question: z.string().trim().min(1, 'Please enter a question.').max(1500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'bot']),
        text: z.string().max(1200),
      })
    )
    .max(12)
    .optional()
    .default([]),
});
