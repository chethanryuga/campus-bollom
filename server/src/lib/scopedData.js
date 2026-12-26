import { prisma } from './prisma.js';
import { ROLES } from '../middleware/auth.js';
import { calculateAttendancePercentage } from './attendance.js';

/**
 * Returns strictly role-scoped campus data with zero secret fields.
 * Enforces Rule 1 (students see only own profile, attendance, fees, submissions, published results),
 * Rule 2 (faculty see only assigned subjects & their class students),
 * Rule 3 (safe zero-class attendance percentage).
 */
export async function getScopedCampusData(user) {
  const [departments, courses, semesters, classGroups, rawSubjects, rawStudents, rawFaculty] =
    await Promise.all([
      prisma.department.findMany({ orderBy: { name: 'asc' } }),
      prisma.course.findMany({
        include: { department: { select: { id: true, name: true, code: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.semester.findMany({ orderBy: { number: 'asc' } }),
      prisma.classGroup.findMany({
        include: {
          course: { select: { id: true, name: true, code: true, departmentId: true } },
          semester: { select: { id: true, number: true, label: true, isActive: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.subject.findMany({
        include: {
          classGroup: {
            include: {
              course: { select: { id: true, name: true, departmentId: true } },
              semester: { select: { id: true, number: true, label: true } },
            },
          },
          faculty: { select: { id: true, fullName: true, email: true, regNo: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.user.findMany({
        where: { role: ROLES.STUDENT, isActive: true },
        select: {
          id: true,
          fullName: true,
          email: true,
          regNo: true,
          phone: true,
          role: true,
          departmentId: true,
          courseId: true,
          semesterId: true,
          classGroupId: true,
          department: { select: { id: true, name: true, code: true } },
          course: { select: { id: true, name: true, code: true } },
          semester: { select: { id: true, number: true, label: true } },
          classGroup: { select: { id: true, name: true, section: true } },
        },
        orderBy: { fullName: 'asc' },
      }),
      prisma.user.findMany({
        where: { role: { in: [ROLES.FACULTY, ROLES.COORDINATOR] }, isActive: true },
        select: {
          id: true,
          fullName: true,
          email: true,
          regNo: true,
          phone: true,
          role: true,
          departmentId: true,
          department: { select: { id: true, name: true, code: true } },
        },
        orderBy: { fullName: 'asc' },
      }),
    ]);

  const role = user.role;
  const userDeptId = user.department?.id || null;
  const userClassId = user.classGroup?.id || null;

  const visibleSubjects = rawSubjects.filter((s) => {
    if (role === ROLES.ADMIN) return true;
    if (role === ROLES.FACULTY) return s.facultyId === user.id;
    if (role === ROLES.STUDENT) return Boolean(userClassId) && s.classGroupId === userClassId;
    if (role === ROLES.COORDINATOR) {
      return Boolean(userDeptId) && s.classGroup.course.departmentId === userDeptId;
    }
    return false;
  });

  const subjectIds = new Set(visibleSubjects.map((s) => s.id));

  const classIds = new Set(
    role === ROLES.ADMIN
      ? classGroups.map((c) => c.id)
      : role === ROLES.COORDINATOR
        ? classGroups.filter((c) => c.course.departmentId === userDeptId).map((c) => c.id)
        : role === ROLES.STUDENT
          ? userClassId
            ? [userClassId]
            : []
          : visibleSubjects.map((s) => s.classGroupId)
  );

  const visibleClasses = classGroups.filter((c) => classIds.has(c.id));
  const courseIds = new Set(visibleClasses.map((c) => c.courseId));
  const depIds = new Set(
    visibleClasses.map((c) => c.course.departmentId).concat(userDeptId ? [userDeptId] : [])
  );

  const visibleStudents = rawStudents.filter((s) => {
    if (role === ROLES.ADMIN) return true;
    if (role === ROLES.STUDENT) return s.id === user.id;
    return Boolean(s.classGroupId) && classIds.has(s.classGroupId);
  });
  const studentIds = new Set(visibleStudents.map((s) => s.id));

  const visibleFaculty = rawFaculty.filter((f) => {
    if (role === ROLES.ADMIN) return true;
    if (role === ROLES.FACULTY) return f.id === user.id;
    if (role === ROLES.COORDINATOR) return f.departmentId === userDeptId;
    if (role === ROLES.STUDENT) return visibleSubjects.some((s) => s.facultyId === f.id);
    return false;
  });

  const [attendanceRaw, assignmentsRaw, submissionsRaw, feesRaw, examsRaw, resultsRaw, timetableRaw] =
    await Promise.all([
      prisma.attendanceRecord.findMany({
        where: {
          subjectId: { in: [...subjectIds] },
          studentId: { in: [...studentIds] },
        },
        include: {
          subject: { select: { id: true, name: true, code: true } },
          student: { select: { id: true, fullName: true, regNo: true } },
        },
        orderBy: [{ date: 'desc' }, { student: { fullName: 'asc' } }],
      }),
      prisma.assignment.findMany({
        where: { subjectId: { in: [...subjectIds] } },
        include: {
          subject: { select: { id: true, name: true, code: true, classGroupId: true } },
        },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.submission.findMany({
        where: {
          studentId: { in: [...studentIds] },
          assignment: { subjectId: { in: [...subjectIds] } },
        },
        include: {
          student: { select: { id: true, fullName: true, regNo: true } },
        },
        orderBy: { submittedAt: 'desc' },
      }),
      role === ROLES.ADMIN || role === ROLES.STUDENT
        ? prisma.feeRecord.findMany({
            where: { studentId: { in: [...studentIds] } },
            include: {
              student: { select: { id: true, fullName: true, regNo: true } },
            },
            orderBy: { dueDate: 'asc' },
          })
        : Promise.resolve([]),
      prisma.exam.findMany({
        where: { subjectId: { in: [...subjectIds] } },
        include: {
          subject: { select: { id: true, name: true, code: true, classGroupId: true } },
        },
        orderBy: { date: 'asc' },
      }),
      prisma.result.findMany({
        where: {
          studentId: { in: [...studentIds] },
          exam: {
            subjectId: { in: [...subjectIds] },
            ...(role === ROLES.STUDENT ? { published: true } : {}),
          },
        },
        include: {
          student: { select: { id: true, fullName: true, regNo: true } },
          exam: { select: { id: true, title: true, maxMarks: true, published: true, date: true } },
        },
      }),
      prisma.timetableSlot.findMany({
        where: { subjectId: { in: [...subjectIds] } },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
              classGroupId: true,
              classGroup: { select: { id: true, name: true } },
              faculty: { select: { id: true, fullName: true } },
            },
          },
        },
        orderBy: { startTime: 'asc' },
      }),
    ]);

  const attendanceSummary = {
    conducted: attendanceRaw.length,
    present: attendanceRaw.filter((a) => a.status === 'PRESENT').length,
    late: attendanceRaw.filter((a) => a.status === 'LATE').length,
    absent: attendanceRaw.filter((a) => a.status === 'ABSENT').length,
    percentage: calculateAttendancePercentage(attendanceRaw),
  };

  return {
    user,
    departments: departments.filter((d) => role === ROLES.ADMIN || depIds.has(d.id)),
    courses: courses
      .filter((c) => role === ROLES.ADMIN || courseIds.has(c.id))
      .map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        durationYrs: c.durationYrs,
        departmentId: c.departmentId,
        departmentName: c.department.name,
      })),
    semesters,
    classes: visibleClasses.map((c) => ({
      id: c.id,
      name: c.name,
      section: c.section,
      courseId: c.courseId,
      courseName: c.course.name,
      departmentId: c.course.departmentId,
      semesterId: c.semesterId,
      semesterNumber: c.semester.number,
      semesterLabel: c.semester.label,
    })),
    subjects: visibleSubjects.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      classGroupId: s.classGroupId,
      className: s.classGroup.name,
      departmentId: s.classGroup.course.departmentId,
      facultyId: s.facultyId,
      facultyName: s.faculty.fullName,
    })),
    students: visibleStudents.map((s) => ({
      id: s.id,
      name: s.fullName,
      email: s.email,
      regNo: s.regNo,
      phone: s.phone,
      role: s.role,
      departmentId: s.departmentId,
      departmentName: s.department?.name || '—',
      courseId: s.courseId,
      courseName: s.course?.name || '—',
      semesterId: s.semesterId,
      semesterLabel: s.semester?.label || '—',
      classGroupId: s.classGroupId,
      className: s.classGroup?.name || '—',
    })),
    faculty: visibleFaculty.map((f) => ({
      id: f.id,
      name: f.fullName,
      email: f.email,
      regNo: f.regNo,
      phone: f.phone,
      role: f.role,
      departmentId: f.departmentId,
      departmentName: f.department?.name || '—',
    })),
    attendance: attendanceRaw.map((a) => ({
      id: a.id,
      subjectId: a.subjectId,
      subjectName: a.subject.name,
      subjectCode: a.subject.code,
      studentId: a.studentId,
      studentName: a.student.fullName,
      regNo: a.student.regNo,
      date: a.date,
      status: a.status,
    })),
    attendanceSummary,
    assignments: assignmentsRaw.map((a) => ({
      id: a.id,
      subjectId: a.subjectId,
      subjectName: a.subject.name,
      classGroupId: a.subject.classGroupId,
      title: a.title,
      description: a.description,
      dueDate: a.dueDate,
    })),
    submissions: submissionsRaw.map((s) => ({
      id: s.id,
      assignmentId: s.assignmentId,
      studentId: s.studentId,
      studentName: s.student.fullName,
      link: s.link,
      submittedAt: s.submittedAt,
    })),
    fees: feesRaw.map((f) => ({
      id: f.id,
      studentId: f.studentId,
      studentName: f.student.fullName,
      regNo: f.student.regNo,
      head: f.head,
      dueAmount: f.dueAmount,
      paidAmount: f.paidAmount,
      dueDate: f.dueDate,
      receipt: f.receipt,
    })),
    exams: examsRaw.map((e) => ({
      id: e.id,
      subjectId: e.subjectId,
      subjectName: e.subject.name,
      classGroupId: e.subject.classGroupId,
      title: e.title,
      date: e.date,
      maxMarks: e.maxMarks,
      published: e.published,
    })),
    results: resultsRaw.map((r) => ({
      id: r.id,
      examId: r.examId,
      examTitle: r.exam.title,
      maxMarks: r.exam.maxMarks,
      published: r.exam.published,
      studentId: r.studentId,
      studentName: r.student.fullName,
      marks: r.marks,
    })),
    timetable: timetableRaw.map((t) => ({
      id: t.id,
      subjectId: t.subjectId,
      subjectName: t.subject.name,
      classGroupId: t.subject.classGroupId,
      className: t.subject.classGroup.name,
      facultyName: t.subject.faculty.fullName,
      day: t.day,
      startTime: t.startTime,
      endTime: t.endTime,
      room: t.room,
    })),
  };
}
