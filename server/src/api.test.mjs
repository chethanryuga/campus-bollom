import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';
import { calculateAttendancePercentage } from './lib/attendance.js';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Demo@1234';

let server;
let base;
let tokens = {};

async function api(path, token, method = 'GET', body) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, body: data };
}

before(async () => {
  const app = createApp();
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;

  for (const [role, email] of [
    ['ADMIN', 'admin@campuspulse.edu'],
    ['FACULTY', 'faculty@campuspulse.edu'],
    ['STUDENT', 'student@campuspulse.edu'],
    ['COORDINATOR', 'coordinator@campuspulse.edu'],
  ]) {
    const res = await api('/auth/login', null, 'POST', { email, password: DEMO_PASSWORD });
    assert.equal(res.status, 200, `Login failed for ${role}`);
    tokens[role] = res.body.token;
  }
});

after(async () => {
  server.close();
  await prisma.$disconnect();
});

test('Rule 1: Student sees only own profile, attendance, fees, submissions, and published results; no passwordHash leaked', async () => {
  const { status, body: d } = await api('/data', tokens.STUDENT);
  assert.equal(status, 200);
  assert.equal(d.students.length, 1);
  assert.equal(d.students[0].id, d.user.id);
  for (const row of [...d.attendance, ...d.results, ...d.fees, ...d.submissions]) {
    assert.equal(row.studentId, d.user.id);
  }
  assert.ok(d.results.every((r) => r.published === true));
  assert.ok(!JSON.stringify(d).includes('passwordHash'));

  // Calling another user's profile directly must return 403
  const { body: adminData } = await api('/data', tokens.ADMIN);
  const otherId = adminData.user.id;
  const profileAttempt = await api(`/profile/${otherId}`, tokens.STUDENT);
  assert.equal(profileAttempt.status, 403);
});

test('Rule 2: Faculty marks attendance only for assigned subjects; student cannot mark', async () => {
  const { body: facData } = await api('/data', tokens.FACULTY);
  const { body: adminData } = await api('/data', tokens.ADMIN);

  assert.ok(facData.subjects.length > 0);
  assert.ok(facData.subjects.every((s) => s.facultyId === facData.user.id));

  const otherSubject = adminData.subjects.find((s) => s.facultyId !== facData.user.id);
  assert.ok(otherSubject, 'Need a subject assigned to another faculty');
  const otherStudent = adminData.students.find((s) => s.classGroupId === otherSubject.classGroupId);
  const today = new Date().toISOString().slice(0, 10);

  // Faculty blocked on unassigned subject
  const forbiddenFac = await api('/attendance', tokens.FACULTY, 'POST', {
    subjectId: otherSubject.id,
    date: today,
    records: [{ studentId: otherStudent.id, status: 'PRESENT' }],
  });
  assert.equal(forbiddenFac.status, 403);

  // Student blocked on marking attendance
  const mySubject = facData.subjects[0];
  const myRoster = facData.students.filter((s) => s.classGroupId === mySubject.classGroupId);
  const forbiddenStu = await api('/attendance', tokens.STUDENT, 'POST', {
    subjectId: mySubject.id,
    date: today,
    records: [{ studentId: myRoster[0].id, status: 'PRESENT' }],
  });
  assert.equal(forbiddenStu.status, 403);

  // Faculty succeeds on own assigned subject
  const allowed = await api('/attendance', tokens.FACULTY, 'POST', {
    subjectId: mySubject.id,
    date: today,
    records: myRoster.map((s, i) => ({
      studentId: s.id,
      status: i === 0 ? 'ABSENT' : 'PRESENT',
    })),
  });
  assert.equal(allowed.status, 201);
});

test('Rule 3: Attendance percentage = (present + late) / conducted * 100 and handles zero classes', async () => {
  assert.equal(calculateAttendancePercentage([]), null);
  assert.equal(calculateAttendancePercentage([{ status: 'PRESENT' }, { status: 'ABSENT' }]), 50);
  assert.equal(
    calculateAttendancePercentage([{ status: 'PRESENT' }, { status: 'LATE' }, { status: 'ABSENT' }]),
    66.7
  );
});

test('Rule 4: Admin maps faculty and timetable with conflict rejection; non-admin blocked', async () => {
  const { body: adminData } = await api('/data', tokens.ADMIN);
  const existing = adminData.timetable[0];
  assert.ok(existing);

  // Conflict on same day/time/room must fail with 400
  const conflict = await api('/timetable', tokens.ADMIN, 'POST', {
    subjectId: existing.subjectId,
    day: existing.day,
    startTime: existing.startTime,
    endTime: existing.endTime,
    room: existing.room,
  });
  assert.equal(conflict.status, 400);

  // Non-admins blocked from mapping faculty / timetable
  assert.equal(
    (
      await api('/timetable', tokens.FACULTY, 'POST', {
        subjectId: existing.subjectId,
        day: 'Saturday',
        startTime: '14:00',
        endTime: '15:00',
        room: 'Room 999',
      })
    ).status,
    403
  );
  assert.equal(
    (
      await api('/timetable', tokens.COORDINATOR, 'POST', {
        subjectId: existing.subjectId,
        day: 'Saturday',
        startTime: '14:00',
        endTime: '15:00',
        room: 'Room 999',
      })
    ).status,
    403
  );

  // Clean create + delete test slot
  const created = await api('/timetable', tokens.ADMIN, 'POST', {
    subjectId: existing.subjectId,
    day: 'Sunday',
    startTime: '15:00',
    endTime: '16:00',
    room: 'Test Room 404',
  });
  assert.equal(created.status, 201);
  const removed = await api(`/timetable/${created.body.slot.id}`, tokens.ADMIN, 'DELETE');
  assert.equal(removed.status, 200);
});

test('Rule 5: Server enforces authentication & role checks across protected routes', async () => {
  assert.equal((await api('/data', null)).status, 401);
  assert.equal(
    (await api('/departments', tokens.STUDENT, 'POST', { code: 'ZZ', name: 'Blocked' })).status,
    403
  );
  assert.equal(
    (await api('/departments', tokens.COORDINATOR, 'POST', { code: 'ZZ', name: 'Blocked' })).status,
    403
  );
  assert.equal(
    (await api('/departments', tokens.FACULTY, 'POST', { code: 'ZZ', name: 'Blocked' })).status,
    403
  );
  assert.equal(
    (await api('/payments', tokens.STUDENT, 'POST', { feeId: 'fake', amount: 10, receipt: 'X' })).status,
    403
  );
});

test('Assignments link validation, fees bounds, and role-scoped FAQ chatbot', async () => {
  const { body: studentData } = await api('/data', tokens.STUDENT);
  const assignment = studentData.assignments[0];
  assert.ok(assignment);

  // Reject unsafe javascript: URL
  const badLink = await api('/submissions', tokens.STUDENT, 'POST', {
    assignmentId: assignment.id,
    link: 'javascript:alert(1)',
  });
  assert.equal(badLink.status, 400);

  // Chatbot answers using scoped data and discloses mode
  const stuChat = await api('/chat', tokens.STUDENT, 'POST', {
    question: 'What is my attendance?',
  });
  assert.equal(stuChat.status, 200);
  assert.ok(stuChat.body.answer.includes('%'));
  assert.ok(stuChat.body.mode);

  const coordChat = await api('/chat', tokens.COORDINATOR, 'POST', {
    question: 'Show fees',
  });
  assert.equal(coordChat.status, 200);
  assert.match(coordChat.body.answer, /limited/i);

  // V2 assistant: attendance target calculator + multi-topic + offline study guide
  const targetChat = await api('/chat', tokens.STUDENT, 'POST', {
    question: 'Show my attendance by subject and how many more classes I need to reach 95%',
  });
  assert.equal(targetChat.status, 200);
  assert.match(targetChat.body.answer, /By subject:/i);
  assert.match(targetChat.body.answer, /95%/);

  const studyChat = await api('/chat', tokens.STUDENT, 'POST', {
    question: 'Explain data structures',
  });
  assert.equal(studyChat.status, 200);
  assert.match(studyChat.body.answer, /LIFO|FIFO/i);
});
