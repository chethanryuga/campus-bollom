import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { AttendanceStatus, PrismaClient, Role } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Demo@1234';

function offsetDay(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  console.log('Seeding CampusBloom (CampusPulse) PostgreSQL database...');

  // Departments
  const cse = await prisma.department.upsert({
    where: { code: 'CSE' },
    update: { name: 'Computer Science & Engineering' },
    create: { code: 'CSE', name: 'Computer Science & Engineering' },
  });

  const ece = await prisma.department.upsert({
    where: { code: 'ECE' },
    update: { name: 'Electronics & Communication' },
    create: { code: 'ECE', name: 'Electronics & Communication' },
  });

  // Courses
  const btechCse = await prisma.course.upsert({
    where: { code: 'BTECH-CSE' },
    update: { name: 'B.Tech Computer Science', departmentId: cse.id, durationYrs: 4 },
    create: { code: 'BTECH-CSE', name: 'B.Tech Computer Science', departmentId: cse.id, durationYrs: 4 },
  });

  const btechEce = await prisma.course.upsert({
    where: { code: 'BTECH-ECE' },
    update: { name: 'B.Tech Electronics', departmentId: ece.id, durationYrs: 4 },
    create: { code: 'BTECH-ECE', name: 'B.Tech Electronics', departmentId: ece.id, durationYrs: 4 },
  });

  // Semesters
  const sem3 = await prisma.semester.upsert({
    where: { number: 3 },
    update: { label: 'Semester 3', isActive: true },
    create: { number: 3, label: 'Semester 3', isActive: true },
  });

  const sem4 = await prisma.semester.upsert({
    where: { number: 4 },
    update: { label: 'Semester 4', isActive: true },
    create: { number: 4, label: 'Semester 4', isActive: true },
  });

  // Class Groups
  const cse3A = await prisma.classGroup.upsert({
    where: {
      courseId_semesterId_section: {
        courseId: btechCse.id,
        semesterId: sem3.id,
        section: 'A',
      },
    },
    update: { name: 'CSE-A' },
    create: {
      name: 'CSE-A',
      section: 'A',
      courseId: btechCse.id,
      semesterId: sem3.id,
    },
  });

  const ece4A = await prisma.classGroup.upsert({
    where: {
      courseId_semesterId_section: {
        courseId: btechEce.id,
        semesterId: sem4.id,
        section: 'A',
      },
    },
    update: { name: 'ECE-A' },
    create: {
      name: 'ECE-A',
      section: 'A',
      courseId: btechEce.id,
      semesterId: sem4.id,
    },
  });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const userSeeds = [
    {
      regNo: 'ADM-001',
      fullName: 'Dr. Kavita Menon',
      email: 'admin@campuspulse.edu',
      role: Role.ADMIN,
      phone: '9000000001',
      departmentId: null,
    },
    {
      regNo: 'CRD-001',
      fullName: 'Prof. Rajesh Nair',
      email: 'coordinator@campuspulse.edu',
      role: Role.COORDINATOR,
      phone: '9000000002',
      departmentId: cse.id,
    },
    {
      regNo: 'FAC-101',
      fullName: 'Dr. Ananya Rao',
      email: 'faculty@campuspulse.edu',
      role: Role.FACULTY,
      phone: '9000000003',
      departmentId: cse.id,
    },
    {
      regNo: 'FAC-102',
      fullName: 'Prof. Vikram Kulkarni',
      email: 'vikram.ece@campuspulse.edu',
      role: Role.FACULTY,
      phone: '9000000004',
      departmentId: ece.id,
    },
    {
      regNo: 'STU-2026-001',
      fullName: 'Aarav Sharma',
      email: 'student@campuspulse.edu',
      role: Role.STUDENT,
      phone: '9000000011',
      departmentId: cse.id,
      courseId: btechCse.id,
      semesterId: sem3.id,
      classGroupId: cse3A.id,
    },
    {
      regNo: 'STU-2026-002',
      fullName: 'Diya Patel',
      email: 'diya.cse@campuspulse.edu',
      role: Role.STUDENT,
      phone: '9000000012',
      departmentId: cse.id,
      courseId: btechCse.id,
      semesterId: sem3.id,
      classGroupId: cse3A.id,
    },
    {
      regNo: 'STU-2026-004',
      fullName: 'Ishita Nair',
      email: 'ishita.cse@campuspulse.edu',
      role: Role.STUDENT,
      phone: '9000000014',
      departmentId: cse.id,
      courseId: btechCse.id,
      semesterId: sem3.id,
      classGroupId: cse3A.id,
    },
    {
      regNo: 'STU-2026-005',
      fullName: 'Kabir Singh',
      email: 'kabir.cse@campuspulse.edu',
      role: Role.STUDENT,
      phone: '9000000015',
      departmentId: cse.id,
      courseId: btechCse.id,
      semesterId: sem3.id,
      classGroupId: cse3A.id,
    },
    {
      regNo: 'STU-2026-006',
      fullName: 'Meera Iyer',
      email: 'meera.cse@campuspulse.edu',
      role: Role.STUDENT,
      phone: '9000000016',
      departmentId: cse.id,
      courseId: btechCse.id,
      semesterId: sem3.id,
      classGroupId: cse3A.id,
    },
    {
      regNo: 'STU-2026-003',
      fullName: 'Rohan Verma',
      email: 'rohan.ece@campuspulse.edu',
      role: Role.STUDENT,
      phone: '9000000013',
      departmentId: ece.id,
      courseId: btechEce.id,
      semesterId: sem4.id,
      classGroupId: ece4A.id,
    },
  ];

  const usersByEmail = {};
  for (const u of userSeeds) {
    const saved = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullName: u.fullName,
        regNo: u.regNo,
        role: u.role,
        phone: u.phone,
        passwordHash,
        departmentId: u.departmentId ?? null,
        courseId: u.courseId ?? null,
        semesterId: u.semesterId ?? null,
        classGroupId: u.classGroupId ?? null,
        isActive: true,
      },
      create: {
        ...u,
        passwordHash,
        departmentId: u.departmentId ?? null,
        courseId: u.courseId ?? null,
        semesterId: u.semesterId ?? null,
        classGroupId: u.classGroupId ?? null,
      },
    });
    usersByEmail[u.email] = saved;
  }

  const facultyCse = usersByEmail['faculty@campuspulse.edu'];
  const facultyEce = usersByEmail['vikram.ece@campuspulse.edu'];
  const cseStudents = [
    usersByEmail['student@campuspulse.edu'],
    usersByEmail['diya.cse@campuspulse.edu'],
    usersByEmail['ishita.cse@campuspulse.edu'],
    usersByEmail['kabir.cse@campuspulse.edu'],
    usersByEmail['meera.cse@campuspulse.edu'],
  ];
  const eceStudent = usersByEmail['rohan.ece@campuspulse.edu'];

  // Subjects
  const ds = await prisma.subject.upsert({
    where: { code_classGroupId: { code: 'CS301', classGroupId: cse3A.id } },
    update: { name: 'Data Structures', facultyId: facultyCse.id },
    create: { name: 'Data Structures', code: 'CS301', classGroupId: cse3A.id, facultyId: facultyCse.id },
  });

  const web = await prisma.subject.upsert({
    where: { code_classGroupId: { code: 'CS302', classGroupId: cse3A.id } },
    update: { name: 'Web Development', facultyId: facultyCse.id },
    create: { name: 'Web Development', code: 'CS302', classGroupId: cse3A.id, facultyId: facultyCse.id },
  });

  const signals = await prisma.subject.upsert({
    where: { code_classGroupId: { code: 'EC401', classGroupId: ece4A.id } },
    update: { name: 'Signals & Systems', facultyId: facultyEce.id },
    create: { name: 'Signals & Systems', code: 'EC401', classGroupId: ece4A.id, facultyId: facultyEce.id },
  });

  // Timetable Slots
  const slots = [
    { subjectId: ds.id, day: 'Monday', startTime: '09:00', endTime: '10:00', room: 'Lab 204' },
    { subjectId: web.id, day: 'Monday', startTime: '11:00', endTime: '12:00', room: 'Studio 12' },
    { subjectId: ds.id, day: 'Wednesday', startTime: '10:00', endTime: '11:00', room: 'Lab 204' },
    { subjectId: web.id, day: 'Friday', startTime: '09:00', endTime: '10:00', room: 'Studio 12' },
    { subjectId: signals.id, day: 'Tuesday', startTime: '10:00', endTime: '11:00', room: 'Room 101' },
  ];

  for (const s of slots) {
    await prisma.timetableSlot.upsert({
      where: {
        subjectId_day_startTime: {
          subjectId: s.subjectId,
          day: s.day,
          startTime: s.startTime,
        },
      },
      update: { endTime: s.endTime, room: s.room },
      create: s,
    });
  }

  // Attendance (past 7 days for CSE, 1 day for ECE)
  for (let i = 0; i < 7; i++) {
    const date = offsetDay(-(i + 1));
    for (let j = 0; j < cseStudents.length; j++) {
      for (const [sIdx, subj] of [ds, web].entries()) {
        const mod = (i + j + sIdx + 1) % 9;
        const status =
          mod === 0
            ? AttendanceStatus.ABSENT
            : mod === 4
              ? AttendanceStatus.LATE
              : AttendanceStatus.PRESENT;
        await prisma.attendanceRecord.upsert({
          where: {
            subjectId_studentId_date: {
              subjectId: subj.id,
              studentId: cseStudents[j].id,
              date,
            },
          },
          update: { status },
          create: { subjectId: subj.id, studentId: cseStudents[j].id, date, status },
        });
      }
    }
  }

  await prisma.attendanceRecord.upsert({
    where: {
      subjectId_studentId_date: {
        subjectId: signals.id,
        studentId: eceStudent.id,
        date: offsetDay(-1),
      },
    },
    update: { status: AttendanceStatus.PRESENT },
    create: {
      subjectId: signals.id,
      studentId: eceStudent.id,
      date: offsetDay(-1),
      status: AttendanceStatus.PRESENT,
    },
  });

  // Assignments (idempotent check by title + subjectId)
  let stackAssign = await prisma.assignment.findFirst({
    where: { subjectId: ds.id, title: 'Build a stack visualizer' },
  });
  if (!stackAssign) {
    stackAssign = await prisma.assignment.create({
      data: {
        subjectId: ds.id,
        title: 'Build a stack visualizer',
        description: 'Create an interactive stack using your preferred language and submit a shareable HTTP(S) project link.',
        dueDate: offsetDay(4),
      },
    });
  }

  let portfolioAssign = await prisma.assignment.findFirst({
    where: { subjectId: web.id, title: 'Responsive portfolio' },
  });
  if (!portfolioAssign) {
    portfolioAssign = await prisma.assignment.create({
      data: {
        subjectId: web.id,
        title: 'Responsive portfolio',
        description: 'Build a mobile-first portfolio with three sections and share the deployed or GitHub link.',
        dueDate: offsetDay(7),
      },
    });
  }

  await prisma.submission.upsert({
    where: {
      assignmentId_studentId: {
        assignmentId: stackAssign.id,
        studentId: cseStudents[0].id,
      },
    },
    update: { link: 'https://example.com/demo-stack' },
    create: {
      assignmentId: stackAssign.id,
      studentId: cseStudents[0].id,
      link: 'https://example.com/demo-stack',
    },
  });

  // Fees (idempotent check by studentId + head)
  for (let j = 0; j < cseStudents.length; j++) {
    const existing = await prisma.feeRecord.findFirst({
      where: { studentId: cseStudents[j].id, head: 'Semester tuition' },
    });
    if (!existing) {
      const paidAmount = j % 3 === 0 ? 25000 : j % 3 === 1 ? 12500 : 0;
      await prisma.feeRecord.create({
        data: {
          studentId: cseStudents[j].id,
          head: 'Semester tuition',
          dueAmount: 25000,
          paidAmount,
          dueDate: offsetDay(14),
          receipt: paidAmount > 0 ? `DEMO-${101 + j}` : '',
        },
      });
    }
  }

  const eceFee = await prisma.feeRecord.findFirst({
    where: { studentId: eceStudent.id, head: 'Semester tuition' },
  });
  if (!eceFee) {
    await prisma.feeRecord.create({
      data: {
        studentId: eceStudent.id,
        head: 'Semester tuition',
        dueAmount: 22000,
        paidAmount: 0,
        dueDate: offsetDay(14),
        receipt: '',
      },
    });
  }

  // Exams & Results
  let midterm = await prisma.exam.findFirst({
    where: { subjectId: ds.id, title: 'Mid-semester assessment' },
  });
  if (!midterm) {
    midterm = await prisma.exam.create({
      data: {
        subjectId: ds.id,
        title: 'Mid-semester assessment',
        date: offsetDay(-9),
        maxMarks: 100,
        published: true,
      },
    });
  }

  let practical = await prisma.exam.findFirst({
    where: { subjectId: web.id, title: 'Web development practical' },
  });
  if (!practical) {
    practical = await prisma.exam.create({
      data: {
        subjectId: web.id,
        title: 'Web development practical',
        date: offsetDay(10),
        maxMarks: 50,
        published: false,
      },
    });
  }

  const sampleMarks = [91, 94, 86, 82, 89];
  for (let i = 0; i < cseStudents.length; i++) {
    await prisma.result.upsert({
      where: {
        examId_studentId: {
          examId: midterm.id,
          studentId: cseStudents[i].id,
        },
      },
      update: { marks: sampleMarks[i] },
      create: {
        examId: midterm.id,
        studentId: cseStudents[i].id,
        marks: sampleMarks[i],
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('Demo logins (password from SEED_DEMO_PASSWORD or Demo@1234):');
  console.log('  ADMIN       -> admin@campuspulse.edu');
  console.log('  COORDINATOR -> coordinator@campuspulse.edu');
  console.log('  FACULTY     -> faculty@campuspulse.edu');
  console.log('  STUDENT     -> student@campuspulse.edu');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
