import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardCheck, Clock } from 'lucide-react';
import { calcPct, formatDate, statusLabel, today } from '../lib/format.js';
import { Avatar, Badge, Card, Empty, Header, Stat, Table } from '../components/BloomUI.jsx';

export function AttendancePage({ d, save }) {
  const canMark = d.user.role === 'ADMIN' || d.user.role === 'FACULTY';
  const [subjectId, setSubjectId] = useState('');
  const [day, setDay] = useState(today());
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selected = d.subjects.find((s) => s.id === subjectId);
  const roster = d.students.filter((s) => s.classGroupId === selected?.classGroupId);
  const rows = d.attendance.filter((a) => !subjectId || a.subjectId === subjectId);
  const pct = calcPct(rows);

  useEffect(() => {
    const existing = {};
    for (const a of d.attendance) {
      if (a.subjectId === subjectId && a.date === day) {
        existing[a.studentId] = a.status;
      }
    }
    setMarks(existing);
  }, [subjectId, day, d.attendance]);

  async function submit() {
    setSaving(true);
    setError('');
    try {
      await save('/attendance', {
        subjectId,
        date: day,
        records: roster.map((s) => ({ studentId: s.id, status: marks[s.id] || 'PRESENT' })),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header
        title="Attendance"
        subtitle="Track subject-wise attendance and live percentages (handles zero classes)."
      />

      <div className="stats-grid three">
        <Stat
          label="Attendance rate"
          value={pct === null ? '—' : `${pct}%`}
          detail="(Present + Late) / conducted × 100"
          icon={ClipboardCheck}
          color="mint"
        />
        <Stat
          label="Present / late"
          value={rows.filter((a) => a.status !== 'ABSENT').length}
          detail="Attended sessions"
          icon={CheckCircle2}
          color="lavender"
        />
        <Stat
          label="Absent"
          value={rows.filter((a) => a.status === 'ABSENT').length}
          detail="Missed sessions"
          icon={Clock}
          color="peach"
        />
      </div>

      <Card title={canMark ? 'Mark attendance (assigned subjects only)' : 'Filter by subject'}>
        <div className="inline-fields">
          <label>
            Subject
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">All subjects</option>
              {d.subjects.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name} ({s.code}) · {s.className}
                </option>
              ))}
            </select>
          </label>
          {canMark && (
            <label>
              Date
              <input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value)} />
            </label>
          )}
        </div>

        {canMark && selected && (
          <>
            <div className="roster-heading">
              <strong>
                {selected.className} · {roster.length} students
              </strong>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setMarks(Object.fromEntries(roster.map((s) => [s.id, 'PRESENT'])))
                }
              >
                Mark all present
              </button>
            </div>
            {roster.length ? (
              roster.map((s, i) => (
                <div className="roster" key={s.id}>
                  <div className="person">
                    <Avatar name={s.name} index={i} />
                    <div>
                      <strong>{s.name}</strong>
                      <small>{s.regNo}</small>
                    </div>
                  </div>
                  <div className="status-buttons">
                    {['PRESENT', 'ABSENT', 'LATE'].map((st) => (
                      <button
                        type="button"
                        key={st}
                        className={(marks[s.id] || 'PRESENT') === st ? `selected ${st.toLowerCase()}` : ''}
                        onClick={() => setMarks((m) => ({ ...m, [s.id]: st }))}
                      >
                        {statusLabel(st)}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <Empty text="No students mapped to this class" />
            )}

            {error && (
              <div className="error-box">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            <div className="end">
              <button
                type="button"
                className="primary"
                onClick={submit}
                disabled={saving || !roster.length || !day}
              >
                <CheckCircle2 size={17} />
                {saving ? 'Saving…' : 'Save attendance'}
              </button>
            </div>
          </>
        )}
      </Card>

      <Card title="Attendance history">
        <Table
          rows={rows}
          exportName="attendance"
          exportRows={(list) =>
            list.map((r) => ({
              Date: r.date,
              Student: r.studentName,
              RegNo: r.regNo,
              Subject: r.subjectName,
              Status: statusLabel(r.status),
            }))
          }
          columns={[
            ['Date', (r) => formatDate(r.date)],
            ['Student', 'studentName'],
            ['Subject', 'subjectName'],
            ['Status', (r) => <Badge value={statusLabel(r.status)} />],
          ]}
        />
      </Card>
    </>
  );
}
