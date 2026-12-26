import {
  ArrowRight,
  BookMarked,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { calcPct, formatDate, money } from '../lib/format.js';
import { BloomMark, Card, Empty, Header, Stat } from '../components/BloomUI.jsx';

export function DashboardPage({ d, go }) {
  const role = d.user.role;
  const attendance = d.attendanceSummary?.percentage ?? calcPct(d.attendance);
  const outstanding = d.fees.reduce((sum, f) => sum + (f.dueAmount - f.paidAmount), 0);
  const submitted = d.submissions.length;

  const dates = [...new Set(d.attendance.map((a) => a.date))].sort().slice(-7);
  const chartData = dates.map((date) => ({
    label: new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    }),
    percentage: calcPct(d.attendance.filter((a) => a.date === date)) ?? 0,
  }));

  return (
    <>
      <Header
        title={`Hey, ${d.user.fullName.split(' ')[0]}!`}
        subtitle="Here's what's happening in your academic space."
      />

      <div className="hero">
        <div className="hero-content">
          <div className="hero-tag">
            <Sparkles size={15} /> YOUR CAMPUS IN SYNC
          </div>
          <h2>
            Make every
            <br />
            campus day bloom.
          </h2>
          <p>Stay on top of learning, attendance, exams, and everything in between.</p>
          <button type="button" onClick={() => go(role === 'STUDENT' ? 'Assignments' : 'Attendance')}>
            {role === 'STUDENT' ? 'Explore assignments' : 'View attendance'} <ArrowRight size={17} />
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit" />
          <div className="hero-bloom">
            <BloomMark size="hero" />
          </div>
          <div className="hero-tile tile-two">
            <BookOpen size={33} />
          </div>
          <div className="hero-tile tile-three">
            <Sparkles size={32} />
          </div>
          <div className="hero-dot dot-one" />
          <div className="hero-dot dot-two" />
          <div className="hero-dot dot-three" />
        </div>
      </div>

      <div className="stats-grid">
        <Stat
          label={role === 'STUDENT' ? 'My subjects' : 'Students'}
          value={role === 'STUDENT' ? d.subjects.length : d.students.length}
          detail={role === 'STUDENT' ? 'Mapped to your class' : 'In your accessible view'}
          icon={role === 'STUDENT' ? BookOpen : Users}
          color="lavender"
        />
        <Stat
          label="Attendance"
          value={attendance === null ? '—' : `${attendance}%`}
          detail={`${d.attendance.length} marked records`}
          icon={ClipboardCheck}
          color="mint"
        />
        <Stat
          label="Assignments"
          value={d.assignments.length}
          detail={`${submitted} submissions received`}
          icon={BookMarked}
          color="peach"
        />
        <Stat
          label={role === 'STUDENT' || role === 'ADMIN' ? 'Outstanding fees' : 'Scheduled exams'}
          value={role === 'ADMIN' || role === 'STUDENT' ? money(outstanding) : d.exams.length}
          detail={
            role === 'ADMIN' || role === 'STUDENT'
              ? 'Across visible fee records'
              : `${d.exams.filter((e) => e.published).length} results published`
          }
          icon={role === 'ADMIN' || role === 'STUDENT' ? Wallet : GraduationCap}
          color="sky"
        />
      </div>

      <div className="dashboard-grid">
        <Card
          title="Attendance overview"
          extra={
            <span className="legend">
              <i /> Present / late %
            </span>
          }
        >
          <div className="chart-summary">
            <strong>{attendance === null ? '—' : `${attendance}%`}</strong>
            <span className="muted">Overall attendance (Recharts)</span>
          </div>
          {chartData.length ? (
            <div style={{ width: '100%', height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#efedf5" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#8e89a0', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#8e89a0', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Attendance']}
                    contentStyle={{ borderRadius: 12, borderColor: '#ebeaf3', fontSize: 12 }}
                  />
                  <Bar dataKey="percentage" fill="#7c57eb" radius={[8, 8, 2, 2]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty text="No attendance recorded" />
          )}
        </Card>

        <Card title="Quick actions">
          <div className="quick-list">
            {[
              [ClipboardCheck, 'Attendance', 'Track daily participation', 'Attendance', 'mint'],
              [BookOpen, 'Assignments', 'See coursework & submissions', 'Assignments', 'peach'],
              [GraduationCap, 'Exams & results', 'Check academic performance', 'Exams & results', 'sky'],
              [Sparkles, 'Bloom Assistant', 'Ask about your campus', 'Bloom Assistant', 'lavender'],
            ].map(([Icon, label, sub, target, c]) => (
              <button type="button" key={target} onClick={() => go(target)}>
                <span className={`quick-icon ${c}`}>
                  <Icon size={20} />
                </span>
                <span>
                  <strong>{label}</strong>
                  <small>{sub}</small>
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="dashboard-grid">
        <Card
          title="Upcoming assignments"
          extra={
            <button type="button" className="text-button" onClick={() => go('Assignments')}>
              View all <ChevronRight size={15} />
            </button>
          }
        >
          {d.assignments.length ? (
            d.assignments.slice(0, 4).map((a) => (
              <div className="activity" key={a.id}>
                <span className="quick-icon peach">
                  <BookOpen size={19} />
                </span>
                <div>
                  <strong>{a.title}</strong>
                  <small>{a.subjectName}</small>
                </div>
                <span className="activity-date">{formatDate(a.dueDate)}</span>
              </div>
            ))
          ) : (
            <Empty />
          )}
        </Card>

        <Card
          title="Weekly schedule"
          extra={
            <button type="button" className="text-button" onClick={() => go('Timetable')}>
              View all <ChevronRight size={15} />
            </button>
          }
        >
          {d.timetable.length ? (
            d.timetable.slice(0, 4).map((t) => (
              <div className="activity" key={t.id}>
                <span className="quick-icon sky">
                  <Clock size={19} />
                </span>
                <div>
                  <strong>{t.subjectName}</strong>
                  <small>
                    {t.day} · {t.room}
                  </small>
                </div>
                <span className="activity-date">{t.startTime}</span>
              </div>
            ))
          ) : (
            <Empty />
          )}
        </Card>
      </div>
    </>
  );
}
