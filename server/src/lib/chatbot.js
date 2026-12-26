import { env } from '../config/env.js';

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const nowDate = () => new Date().toISOString().slice(0, 10);
const rate = (rows) =>
  rows.length
    ? Math.round((rows.filter((r) => r.status !== 'ABSENT').length / rows.length) * 1000) / 10
    : null;
const countLines = (rows, format, limit = 12) =>
  rows.length
    ? rows.slice(0, limit).map(format).join('\n') +
      (rows.length > limit ? `\n…${rows.length - limit} more in the corresponding page.` : '')
    : 'No matching records in your authorized view.';
const stats = (rows) => ({
  total: rows.length,
  present: rows.filter((r) => r.status === 'PRESENT').length,
  late: rows.filter((r) => r.status === 'LATE').length,
  absent: rows.filter((r) => r.status === 'ABSENT').length,
  percentage: rate(rows),
});
const normalize = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s%.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const includesName = (q, name) => {
  const n = normalize(name);
  return n.length > 2 && q.includes(n);
};

const TOPICS = [
  ['attendance', /\b(attendance|absent|present|late|bunk|missed|participation|attended|percentage)\b/],
  ['fees', /\b(fee|fees|tuition|payment|payments|paid|receipt|receipts|outstanding|balance|due amount)\b/],
  ['assignments', /\b(assignment|assignments|homework|coursework|submission|submissions|submit|deadline|deadlines|pending work|task|tasks|project link)\b/],
  ['results', /\b(result|results|mark|marks|grade|grades|score|scores|performance|rank|highest|topper)\b/],
  ['exams', /\b(exam|exams|assessment|assessments|test|tests|practical)\b/],
  ['timetable', /\b(timetable|schedule|scheduled|class today|classes today|class tomorrow|lecture|lectures|period|periods|room|lab|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/],
  ['people', /\b(student|students|faculty|teacher|teachers|staff|professor|coordinator|people|roster|registration)\b/],
  ['setup', /\b(subject|subjects|course|courses|department|departments|semester|semesters|class|classes|section|sections)\b/],
  ['overview', /\b(summary|overview|dashboard|statistics|stats|report|insights|snapshot|progress|everything)\b/],
  ['help', /\b(how to|how do|how can|where do|where can|guide|help|navigate|export|csv|create|add|publish|change|edit)\b/],
];

const simple = (answer, source = 'Campus records', topic = '') => ({
  answer,
  source,
  topic,
  mode: 'Campus intelligence · offline',
});

export function assistantMode() {
  const provider = (env.aiProvider || '').toLowerCase();
  const hasGeminiKey = Boolean((env.geminiApiKey || '').trim());
  const hasOpenAiKey = Boolean((env.openaiApiKey || '').trim());

  if (provider === 'openai' && hasOpenAiKey) {
    return { mode: 'AI configured', provider: 'OpenAI', model: env.aiModel || 'gpt-4o-mini' };
  }
  if ((provider === 'gemini' || !provider) && hasGeminiKey) {
    return { mode: 'AI configured', provider: 'Gemini', model: env.aiModel || 'gemini-2.0-flash' };
  }
  return { mode: 'Campus intelligence · offline', provider: 'Local', model: null };
}

function scopes(d, q) {
  const matchedSubjects = d.subjects.filter((s) => includesName(q, s.name) || includesName(q, s.code));
  const matchedPeople = d.students.filter((s) => includesName(q, s.name) || includesName(q, s.regNo));
  const matchedClasses = d.classes.filter((c) => includesName(q, c.name));

  const subjectSet = new Set(matchedSubjects.map((s) => s.id));
  const studentSet = new Set(matchedPeople.map((s) => s.id));
  const classSet = new Set(matchedClasses.map((c) => c.id));

  const students = d.students.filter(
    (s) => (!studentSet.size || studentSet.has(s.id)) && (!classSet.size || classSet.has(s.classGroupId))
  );
  const subjects = d.subjects.filter(
    (s) => (!subjectSet.size || subjectSet.has(s.id)) && (!classSet.size || classSet.has(s.classGroupId))
  );

  const allowedStudent = new Set(students.map((s) => s.id));
  const allowedSubject = new Set(subjects.map((s) => s.id));
  const exams = d.exams.filter((e) => allowedSubject.has(e.subjectId));
  const examIDs = new Set(exams.map((e) => e.id));
  const assignments = d.assignments.filter((a) => allowedSubject.has(a.subjectId));
  const assignmentIDs = new Set(assignments.map((a) => a.id));

  return {
    students,
    subjects,
    exams,
    assignments,
    attendance: d.attendance.filter((a) => allowedStudent.has(a.studentId) && allowedSubject.has(a.subjectId)),
    fees: d.fees.filter((f) => allowedStudent.has(f.studentId)),
    results: d.results.filter((r) => allowedStudent.has(r.studentId) && examIDs.has(r.examId)),
    submissions: d.submissions.filter((s) => allowedStudent.has(s.studentId) && assignmentIDs.has(s.assignmentId)),
    timetable: d.timetable.filter((t) => allowedSubject.has(t.subjectId)),
    label:
      [...matchedSubjects.map((s) => s.name), ...matchedPeople.map((s) => s.name), ...matchedClasses.map((c) => c.name)].join(', ') ||
      'your authorized view',
  };
}

function dateParts(q) {
  const current = new Date();
  const today = nowDate();
  let date = null;
  let day = null;
  if (/\btoday\b/.test(q)) {
    date = today;
    day = current.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  }
  if (/\btomorrow\b/.test(q)) {
    const next = new Date(current);
    next.setUTCDate(next.getUTCDate() + 1);
    date = next.toISOString().slice(0, 10);
    day = next.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  }
  if (/\byesterday\b/.test(q)) {
    const prev = new Date(current);
    prev.setUTCDate(prev.getUTCDate() - 1);
    date = prev.toISOString().slice(0, 10);
    day = prev.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  }
  const iso = q.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  if (iso && !Number.isNaN(Date.parse(iso))) {
    date = iso;
    day = new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  }
  const named = q.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/)?.[0];
  if (named) day = named[0].toUpperCase() + named.slice(1);
  return { date, day, today };
}

export function offlineAnswer(question, d, history = []) {
  let q = normalize(question);
  const role = d.user.role;
  const isStudent = role === 'STUDENT';
  const isAdmin = role === 'ADMIN';
  const isStaff = role === 'ADMIN' || role === 'FACULTY';

  const prior = history.filter((m) => m.role === 'user').at(-1);
  if (
    q.length < 100 &&
    prior &&
    /^(what about|and|how about|show me more|tell me more|more details|for |on |which |when |how much|what is the|what are the)/.test(q) &&
    !TOPICS.some(([, regex]) => regex.test(q))
  ) {
    q = normalize(`${prior.text} ${q}`);
  }

  const { date, day, today } = dateParts(q);
  const s = scopes(d, q);
  const hits = TOPICS.filter(([, regex]) => regex.test(q)).map(([k]) => k);
  const has = (x) => hits.includes(x);
  const lines = [];

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/.test(q)) {
    return simple(
      `Hey ${d.user.fullName.split(' ')[0]}! I’m Bloom. Ask about your records, upcoming classes, marks, assignment deadlines, or fee balance. You can also ask how to use any campus feature.`,
      'CampusBloom guide',
      'greeting'
    );
  }
  if (/^(thank you|thanks|great|awesome)[!. ]*$/.test(q)) {
    return simple('You’re welcome! Ask me anything else about your campus or coursework.', 'CampusBloom guide', 'greeting');
  }
  if (/\b(who am i|my profile|my details|my account|my registration|my role)\b/.test(q)) {
    return simple(
      `Your profile\n• Name: ${d.user.fullName}\n• Role: ${role}\n• Registration: ${d.user.regNo || 'Not assigned'}\n• Department: ${d.user.department?.name || 'Not assigned'}\n• Class: ${d.user.classGroup?.name || 'Not assigned'}`,
      'Your profile',
      'people'
    );
  }

  if (has('help')) {
    if (/(attendance|mark present|mark absent)/.test(q)) {
      return simple(
        isStaff
          ? 'Open Attendance → select your subject and date → choose Present, Absent or Late for each student → Save attendance. Faculty can mark only assigned subjects.'
          : 'Open Attendance to view your own subject-wise records and percentage. Faculty members mark attendance.',
        'CampusBloom guide',
        'attendance'
      );
    }
    if (/(assignment|submission|submit)/.test(q)) {
      return simple(
        isStudent
          ? 'Open Assignments → choose the coursework card → Submit work → paste a shareable HTTP(S) link → Submit link. You can update your link anytime.'
          : 'Open Assignments → New assignment → select a subject, enter title, instructions and due date → Publish assignment.',
        'CampusBloom guide',
        'assignments'
      );
    }
    if (/(exam|result|marks|publish)/.test(q)) {
      return simple(
        isStaff
          ? 'Open Exams & results → Schedule exam → select a draft exam → enter every student’s marks → Save marks → Publish saved results. Published results are locked.'
          : 'Open Exams & results. Your own marks appear only after faculty publishes the result.',
        'CampusBloom guide',
        'results'
      );
    }
    if (/(fee|payment|receipt)/.test(q)) {
      return simple(
        isAdmin
          ? 'Open Fees → Add fee, or click Record payment on an unpaid fee → enter the simulated amount and receipt reference. No real funds are collected.'
          : isStudent
            ? 'Open Fees to see your own fee heads, payment status, balance, and receipt references.'
            : 'Fee details are limited to administrators and the relevant student.',
        'CampusBloom guide',
        'fees'
      );
    }
    if (/(csv|export|download)/.test(q)) {
      return simple(
        'Open a table such as Attendance or Results, filter rows with the search bar if needed, and click CSV. Only visible records are exported.',
        'CampusBloom guide',
        'help'
      );
    }
  }

  if (has('overview')) {
    const a = stats(s.attendance);
    return simple(
      `Academic snapshot · ${s.label}\n• Students: ${s.students.length}\n• Subjects: ${s.subjects.length}\n• Attendance: ${a.percentage === null ? 'Not recorded' : `${a.percentage}%`} (${a.total} marked records)\n• Assignments: ${s.assignments.length} / ${s.submissions.length} submissions\n• Scheduled exams: ${s.exams.length}\n• Published results: ${s.results.filter((r) => r.published).length}${isAdmin || isStudent ? `\n• Outstanding fees: ${money(s.fees.reduce((n, f) => n + f.dueAmount - f.paidAmount, 0))}` : ''}`,
      'Campus dashboard',
      'overview'
    );
  }

  if (has('attendance')) {
    let rows = s.attendance;
    if (date) rows = rows.filter((r) => r.date === date);
    const status = stats(rows);
    let out = `Attendance · ${s.label}${date ? ` · ${date}` : ''}\n${
      status.total
        ? `• ${status.percentage}% attended (${status.total} marked sessions)\n• Present: ${status.present}  |  Late: ${status.late}  |  Absent: ${status.absent}`
        : 'No attendance recorded for this selection (0 classes conducted).'
    }`;

    const target =
      q.match(/(?:reach|maintain|target|above|minimum|need|required|to)\s*(\d+(?:\.\d+)?)\s*%/)?.[1] ||
      q.match(/(\d+(?:\.\d+)?)\s*%\s*attendance/)?.[1];
    if (target && status.total) {
      const p = Number(target) / 100;
      const yes = status.present + status.late;
      if (p > 0 && p < 1) {
        const needed = Math.max(0, Math.ceil((p * status.total - yes) / (1 - p) - 1e-10));
        out += `\n• To reach ${target}%: attend ${needed} additional consecutive session${needed === 1 ? '' : 's'}, assuming no further absences.`;
      } else if (p === 1) {
        out += '\n• A 100% target is possible only if no absence has been recorded.';
      }
    }

    if (!date && s.subjects.length > 1 && /subject|breakdown|each|which|compare|lowest|highest/.test(q)) {
      out +=
        '\n\nBy subject:\n' +
        countLines(s.subjects, (x) => {
          const r = stats(rows.filter((a) => a.subjectId === x.id));
          return `• ${x.name}: ${r.percentage === null ? 'No records' : `${r.percentage}% (${r.total} records)`}`;
        });
    }

    if (/absent|missed|absence/.test(q) && rows.length) {
      const absent = rows.filter((r) => r.status === 'ABSENT');
      out +=
        '\n\nAbsences:\n' +
        countLines(absent, (r) => `• ${r.date} · ${r.subjectName}${!isStudent ? ` · ${r.studentName}` : ''}`, 8);
    }

    if (!isStudent && /below|low|risk|shortage|at risk/.test(q)) {
      const threshold = Number(q.match(/(\d+)\s*%/)?.[1] || 75);
      const list = s.students
        .map((p) => ({ name: p.name, pct: rate(rows.filter((r) => r.studentId === p.id)) }))
        .filter((p) => p.pct !== null && p.pct < threshold)
        .sort((a, b) => a.pct - b.pct);
      out += `\n\nStudents below ${threshold}%:\n` + countLines(list, (p) => `• ${p.name}: ${p.pct}%`);
    }

    lines.push(`${out}\nPresent and Late count as attended.`);
  }

  if (has('fees')) {
    if (!isAdmin && !isStudent) {
      lines.push('Fee details are limited to administrators and the relevant student.');
    } else {
      const due = s.fees.reduce((n, f) => n + f.dueAmount, 0);
      const paid = s.fees.reduce((n, f) => n + f.paidAmount, 0);
      const list = s.fees.filter((f) => !/pending|outstanding|unpaid/.test(q) || f.paidAmount < f.dueAmount);
      lines.push(
        `Fees · ${s.label}\n• Total billed: ${money(due)}\n• Paid: ${money(paid)}\n• Outstanding: ${money(due - paid)}\n${countLines(
          list,
          (f) =>
            `• ${isAdmin ? `${f.studentName} · ` : ''}${f.head}: ${money(f.dueAmount - f.paidAmount)} remaining; due ${f.dueDate}${f.receipt ? ` · Receipt ${f.receipt}` : ''}`,
          8
        )}\nPayments are simulated.`
      );
    }
  }

  if (has('assignments')) {
    const pending = /pending|not submit|need to submit|left|unfinished|overdue/.test(q);
    const upcoming = /upcoming|next|due soon|deadline/.test(q);
    let rows = s.assignments.filter((a) => !date || a.dueDate === date);
    if (pending && isStudent) rows = rows.filter((a) => !s.submissions.some((x) => x.assignmentId === a.id));
    if (/overdue/.test(q)) rows = rows.filter((a) => a.dueDate < today);
    else if (upcoming) rows = rows.filter((a) => a.dueDate >= today);
    lines.push(
      `Assignments · ${s.label}\n${countLines(
        rows,
        (a) => {
          const sent = s.submissions.filter((x) => x.assignmentId === a.id);
          const status = isStudent ? (sent.length ? 'Submitted' : a.dueDate < today ? 'Overdue' : 'Pending') : `${sent.length} submitted`;
          return `• ${a.title} — ${a.subjectName}\n  Due ${a.dueDate} | ${status}`;
        },
        10
      )}`
    );
  }

  if (has('results') && !has('attendance')) {
    let rows = isStudent || /published/.test(q) ? s.results.filter((r) => r.published) : s.results;
    const avg = rows.length
      ? Math.round((rows.reduce((n, r) => n + (r.marks / r.maxMarks) * 100, 0) / rows.length) * 10) / 10
      : null;
    if (/highest|topper|best|rank/.test(q)) {
      rows = [...rows].sort((a, b) => b.marks / b.maxMarks - a.marks / a.maxMarks);
    }
    lines.push(
      `Results · ${s.label}\n${
        avg === null
          ? 'No results matching this request.'
          : `• Average across visible results: ${avg}%\n${countLines(
              rows,
              (r) =>
                `• ${isStudent ? '' : `${r.studentName} · `}${r.examTitle}: ${r.marks}/${r.maxMarks} (${Math.round((r.marks / r.maxMarks) * 100)}%) · ${r.published ? 'Published' : 'Draft'}`,
              10
            )}`
      }`
    );
  }

  if (has('exams') && (!has('results') || /schedule|when|upcoming|next/.test(q))) {
    let rows = s.exams.filter((e) => !date || e.date === date);
    if (/upcoming|next|future/.test(q)) rows = rows.filter((e) => e.date >= today);
    lines.push(
      `Exam schedule · ${s.label}\n${countLines(
        rows,
        (e) =>
          `• ${e.title} · ${e.subjectName}\n  ${e.date} | Max ${e.maxMarks} marks | ${e.published ? 'Results published' : 'Results pending'}`
      )}`
    );
  }

  if (has('timetable') && !has('exams')) {
    const rows = s.timetable.filter((t) => !day || t.day === day);
    lines.push(
      `Timetable · ${day || 'weekly view'}\n${countLines(
        rows,
        (t) => `• ${t.day} ${t.startTime}–${t.endTime} · ${t.subjectName}\n  ${t.room} · ${t.facultyName} · ${t.className}`
      )}`
    );
  }

  if (has('people') && !has('attendance') && !has('fees') && !has('assignments') && !has('results')) {
    const faculty = d.faculty.filter((f) => !s.subjects.length || s.subjects.some((x) => x.facultyId === f.id));
    if (/faculty|teacher|staff|professor/.test(q)) {
      lines.push(`Faculty in your accessible view · ${faculty.length}\n${countLines(faculty, (f) => `• ${f.name} · ${f.departmentName}`)}`);
    } else if (isStudent) {
      lines.push('You can see only your own student profile. You cannot retrieve another student’s records.');
    } else {
      lines.push(`Students in ${s.label} · ${s.students.length}\n${countLines(s.students, (p) => `• ${p.name} · ${p.className} · ${p.regNo}`)}`);
    }
  }

  if (has('setup') && lines.length === 0) {
    if (/department/.test(q)) lines.push(`Departments · ${d.departments.length}\n${countLines(d.departments, (p) => `• ${p.name} (${p.code})`)}`);
    else if (/course/.test(q)) lines.push(`Courses · ${d.courses.length}\n${countLines(d.courses, (p) => `• ${p.name} · ${p.departmentName}`)}`);
    else if (/semester|class|section/.test(q)) lines.push(`Classes and semesters\n${countLines(d.classes, (p) => `• ${p.name} · ${p.courseName} · ${p.semesterLabel}`)}`);
    else lines.push(`Subjects in ${s.label}\n${countLines(s.subjects, (p) => `• ${p.code} · ${p.name} · ${p.className} · ${p.facultyName}`)}`);
  }

  if (lines.length) {
    return simple(lines.join('\n\n'), 'Authorized campus data', hits[0]);
  }

  const learning = [
    [/\b(react|jsx)\b/, 'React is a JavaScript library for building interfaces from reusable components. JSX describes those components cleanly. When state changes, React updates the UI efficiently.'],
    [/\b(node\.js|nodejs|express|rest api|api)\b/, 'Node.js runs JavaScript on the server. Express defines REST routes like GET /api/data and POST /api/attendance, using JSON payloads between client and server.'],
    [/\b(sql|postgres|postgresql|prisma|database|primary key|foreign key)\b/, 'PostgreSQL organizes data into relational tables with primary keys (unique IDs) and foreign keys (relationships). Prisma provides type-safe queries, schema syncing, and migrations.'],
    [/\b(data structures?|stacks?|queues?|linked lists?|algorithms?)\b/, 'Data structures organize data for fast access: stacks are LIFO (last-in, first-out), queues are FIFO (first-in, first-out), and linked lists chain nodes via pointers. Compare time and space complexity when choosing one.'],
    [/\b(study|revise|revision|prepare|learn|tips|time management)\b/, 'Try a focused study routine: list topics, master one concept at a time, solve practice questions, summarize in your own words, and schedule spaced revision using your timetable.'],
    [/\b(auth|authentication|authorization|password hashing|jwt|bcrypt|security)\b/, 'Authentication verifies identity (JWT login with bcrypt hashes); authorization enforces permissions on every server route so students cannot access other users’ records.'],
  ];
  const info = learning.find(([regex]) => regex.test(q));
  if (info) return simple(info[1], 'Offline study guide', 'learning');

  return simple(
    'I can help with attendance (including targets & absences), fee balances & receipts, assignments & deadlines, marks, exams, timetable by day, courses, faculty, profiles, reports, and study basics.\n\nFor open-ended general questions, add GEMINI_API_KEY (or OPENAI_API_KEY) to server/.env and restart the server.',
    'CampusBloom guide',
    'unknown'
  );
}

// Strip names, emails, registration numbers, passwords, and submission URLs before calling an external AI
export function aiContext(d) {
  const role = d.user.role;
  return {
    role,
    today: nowDate(),
    data_policy: 'Fictional demo data. No personal names, emails, passwords, tokens, URLs, or registration numbers are included.',
    totalStudents: d.students.length,
    totalFaculty: d.faculty.length,
    departments: d.departments.map((x) => x.name),
    classes: d.classes.map((x) => ({ name: x.name, course: x.courseName, semester: x.semesterLabel })),
    subjects: d.subjects.map((sub) => ({
      name: sub.name,
      code: sub.code,
      class: sub.className,
      attendance: stats(d.attendance.filter((x) => x.subjectId === sub.id)),
    })),
    attendance: stats(d.attendance),
    recentAttendance:
      role === 'STUDENT'
        ? d.attendance.slice(0, 60).map((x) => ({ date: x.date, subject: x.subjectName, status: x.status }))
        : [],
    assignments: d.assignments.slice(0, 40).map((a) => ({
      title: a.title,
      subject: a.subjectName,
      dueDate: a.dueDate,
      submissions: d.submissions.filter((sub) => sub.assignmentId === a.id).length,
    })),
    timetable: d.timetable.slice(0, 60).map((t) => ({
      day: t.day,
      start: t.startTime,
      end: t.endTime,
      subject: t.subjectName,
      room: t.room,
    })),
    exams: d.exams.slice(0, 40).map((e) => ({
      title: e.title,
      subject: e.subjectName,
      date: e.date,
      maxMarks: e.maxMarks,
      published: e.published,
    })),
    results: role === 'STUDENT' ? d.results.map((r) => ({ exam: r.examTitle, marks: r.marks, maxMarks: r.maxMarks })) : [],
    resultAverage: d.results.length
      ? Math.round((d.results.reduce((n, r) => n + (r.marks / r.maxMarks) * 100, 0) / d.results.length) * 10) / 10
      : null,
    fees:
      role === 'ADMIN' || role === 'STUDENT'
        ? {
            totalDue: d.fees.reduce((n, f) => n + f.dueAmount, 0),
            paid: d.fees.reduce((n, f) => n + f.paidAmount, 0),
            ownRecords:
              role === 'STUDENT'
                ? d.fees.map((f) => ({ head: f.head, due: f.dueAmount, paid: f.paidAmount, dueDate: f.dueDate }))
                : [],
          }
        : null,
  };
}

export async function answerCampusQuestion(question, scopedData, history = []) {
  const local = offlineAnswer(question, scopedData, history);
  const config = assistantMode();
  if (config.provider === 'Local') {
    return local;
  }

  const isGeneral =
    /\b(explain|what is|what are|why|difference between|teach|write|code|example|solve|meaning|summarize|translate|recommend|ideas|how does)\b/i.test(
      question
    ) &&
    (['unknown', 'learning', 'setup', 'help'].includes(local.topic) ||
      (/\b(explain|teach|write|code|solve|translate|meaning|difference between)\b/i.test(question) &&
        !/\b(my|our|campus|this college|student id|assigned|due date|attendance percentage)\b/i.test(question)));

  if (local.topic !== 'unknown' && !isGeneral) {
    return local;
  }

  const system =
    'You are Bloom, a helpful college and study assistant. Answer concisely and accurately using simple examples when helpful. Use the authorized fictional campus context only for campus answers. Never invent campus facts, expose secrets, or pretend to modify data.';
  const context = JSON.stringify(aiContext(scopedData));
  const recent = history
    .filter((x) => x.role === 'user')
    .slice(-4)
    .map((x) => ({ role: 'user', content: String(x.text || '').slice(0, 1000) }));

  try {
    let response;
    if (config.provider === 'OpenAI') {
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(18000),
        body: JSON.stringify({
          model: config.model,
          store: false,
          max_completion_tokens: 1000,
          messages: [
            { role: 'system', content: `${system}\nAuthorized campus context: ${context}` },
            ...recent,
            { role: 'user', content: question },
          ],
        }),
      });
    } else {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(18000),
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${system}\nAuthorized campus context: ${context}\nRecent questions: ${JSON.stringify(recent)}\nUser question: ${question}`,
                  },
                ],
              },
            ],
            generationConfig: { maxOutputTokens: 700, temperature: 0.2 },
          }),
        }
      );
    }

    if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
    const data = await response.json();
    const answer =
      config.provider === 'OpenAI'
        ? data.choices?.[0]?.message?.content
        : data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty AI response');

    return {
      answer: answer.trim().slice(0, 6000),
      mode: `Generative AI · ${config.provider}`,
      source: 'AI-generated answer · verify important details',
      topic: 'general',
    };
  } catch (err) {
    console.warn('[Bloom Assistant] Provider failed, falling back offline:', err.message);
    return {
      ...local,
      notice: 'The AI provider is temporarily unavailable. Showing the local campus assistant response instead.',
    };
  }
}
