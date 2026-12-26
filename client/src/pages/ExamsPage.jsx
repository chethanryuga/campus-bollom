import { useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, ChevronRight, GraduationCap, Trash2 } from 'lucide-react';
import { formatDate } from '../lib/format.js';
import { Action, Avatar, Badge, Card, Header, Table } from '../components/BloomUI.jsx';

export function ExamsPage({ d, open, save, confirmAction }) {
  const isStaff = d.user.role === 'ADMIN' || d.user.role === 'FACULTY';
  const [examId, setExamId] = useState('');
  const [marks, setMarks] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const exam = d.exams.find((e) => e.id === examId);
  const roster = d.students.filter((s) => s.classGroupId === exam?.classGroupId);

  useEffect(() => {
    const initial = {};
    for (const r of d.results) {
      if (r.examId === examId) initial[r.studentId] = r.marks;
    }
    setMarks(initial);
  }, [examId, d.results]);

  async function execute(endpoint, body) {
    setBusy(true);
    setError('');
    try {
      await save(endpoint, body);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header title="Exams & results" subtitle="Schedule exams, enter marks, and publish locked results.">
        {isStaff && (
          <Action
            onClick={() =>
              open({
                title: 'Schedule exam',
                endpoint: '/exams',
                fields: [
                  {
                    name: 'subjectId',
                    label: 'Subject',
                    type: 'select',
                    options: d.subjects.map((s) => ({
                      value: s.id,
                      label: `${s.name} (${s.className})`,
                    })),
                  },
                  { name: 'title', label: 'Exam title' },
                  { name: 'date', label: 'Exam date', type: 'date' },
                  { name: 'maxMarks', label: 'Maximum marks', type: 'number', min: 1, max: 1000 },
                ],
              })
            }
          >
            Schedule exam
          </Action>
        )}
      </Header>

      <div className="assignment-grid">
        {d.exams.map((e, i) => (
          <Card
            key={e.id}
            title={e.title}
            extra={
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Badge value={e.published ? 'Published' : 'Draft'} />
                {isStaff && (!e.published || d.user.role === 'ADMIN') && (
                  <button
                    type="button"
                    className="icon-button del"
                    aria-label={`Delete ${e.title}`}
                    onClick={() =>
                      confirmAction({
                        title: 'Delete exam?',
                        message: `Remove "${e.title}" and its associated marks?`,
                        endpoint: `/exams/${e.id}`,
                        method: 'DELETE',
                        danger: true,
                        confirmLabel: 'Delete',
                      })
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            }
          >
            <div className={`assignment-banner ${['lavender', 'sky', 'mint'][i % 3]}`}>
              <GraduationCap size={34} />
              <span>{e.subjectName}</span>
            </div>
            <div className="assignment-meta">
              <span>
                <CalendarDays size={16} /> {formatDate(e.date)}
              </span>
              <span>{e.maxMarks} max marks</span>
            </div>
            {isStaff && !e.published && (
              <button type="button" className="secondary" onClick={() => setExamId(e.id)}>
                Enter marks <ChevronRight size={16} />
              </button>
            )}
          </Card>
        ))}
      </div>

      {isStaff && (
        <Card title="Marks entry">
          <label style={{ maxWidth: 420 }}>
            Select a draft exam
            <select value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Choose an exam</option>
              {d.exams
                .filter((e) => !e.published)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} ({e.subjectName})
                  </option>
                ))}
            </select>
          </label>

          {exam && !exam.published && (
            <form
              style={{ marginTop: 14 }}
              onSubmit={(e) => {
                e.preventDefault();
                execute('/results', {
                  examId: exam.id,
                  records: roster.map((s) => ({ studentId: s.id, marks: Number(marks[s.id]) })),
                });
              }}
            >
              {roster.map((s, i) => (
                <div className="roster" key={s.id}>
                  <div className="person">
                    <Avatar name={s.name} index={i} />
                    <div>
                      <strong>{s.name}</strong>
                      <small>{s.regNo}</small>
                    </div>
                  </div>
                  <label className="marks-field">
                    <span>Out of {exam.maxMarks}</span>
                    <input
                      aria-label={`Marks for ${s.name}`}
                      type="number"
                      required
                      min="0"
                      max={exam.maxMarks}
                      step="any"
                      value={marks[s.id] ?? ''}
                      onChange={(e) => setMarks((m) => ({ ...m, [s.id]: e.target.value }))}
                    />
                  </label>
                </div>
              ))}

              {error && (
                <div className="error-box">
                  <AlertCircle size={17} />
                  <span>{error}</span>
                </div>
              )}

              <div className="end">
                <button
                  type="button"
                  className="secondary"
                  disabled={busy || !roster.length}
                  onClick={() =>
                    confirmAction({
                      title: 'Publish & lock results?',
                      message:
                        'Once published, marks are permanently locked and visible to students.',
                      confirmLabel: 'Publish results',
                      danger: false,
                      onConfirm: () => execute('/publish', { examId: exam.id }),
                    })
                  }
                >
                  Publish saved results
                </button>
                <button type="submit" className="primary" disabled={busy || !roster.length}>
                  Save marks
                </button>
              </div>
            </form>
          )}
        </Card>
      )}

      <Card title="Results">
        <Table
          rows={d.results}
          exportName="results"
          exportRows={(list) =>
            list.map((r) => ({
              Student: r.studentName,
              Exam: r.examTitle,
              Marks: r.marks,
              MaxMarks: r.maxMarks,
              Percent: `${Math.round((r.marks / r.maxMarks) * 100)}%`,
              Status: r.published ? 'Published' : 'Draft',
            }))
          }
          columns={[
            ['Student', 'studentName'],
            ['Exam', 'examTitle'],
            ['Marks', (r) => `${r.marks} / ${r.maxMarks}`],
            ['Percentage', (r) => `${Math.round((r.marks / r.maxMarks) * 100)}%`],
            ['Status', (r) => <Badge value={r.published ? 'Published' : 'Draft'} />],
          ]}
        />
      </Card>
    </>
  );
}
