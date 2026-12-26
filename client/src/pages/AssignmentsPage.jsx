import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Trash2, Users } from 'lucide-react';
import { formatDate, today } from '../lib/format.js';
import { Action, Badge, Card, Empty, Header } from '../components/BloomUI.jsx';

export function AssignmentsPage({ d, open, confirmDelete }) {
  const isStaff = d.user.role === 'ADMIN' || d.user.role === 'FACULTY';
  const isStudent = d.user.role === 'STUDENT';

  return (
    <>
      <Header title="Assignments" subtitle="Publish coursework, submit HTTP(S) links, and track status.">
        {isStaff && (
          <Action
            onClick={() =>
              open({
                title: 'Publish assignment',
                endpoint: '/assignments',
                submit: 'Publish assignment',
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
                  { name: 'title', label: 'Assignment title' },
                  { name: 'description', label: 'Instructions', type: 'textarea' },
                  { name: 'dueDate', label: 'Due date', type: 'date' },
                ],
              })
            }
          >
            New assignment
          </Action>
        )}
      </Header>

      {d.assignments.length ? (
        <div className="assignment-grid">
          {d.assignments.map((a, i) => {
            const subs = d.submissions.filter((s) => s.assignmentId === a.id);
            const status =
              isStudent && subs.length ? 'Submitted' : a.dueDate < today() ? 'Overdue' : 'Open';
            const total = d.students.filter((s) => s.classGroupId === a.classGroupId).length;

            return (
              <Card
                key={a.id}
                title={a.title}
                extra={
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Badge value={status} />
                    {isStaff && (
                      <button
                        type="button"
                        className="icon-button del"
                        aria-label={`Delete ${a.title}`}
                        onClick={() =>
                          confirmDelete({
                            title: 'Delete assignment?',
                            message: `Remove "${a.title}" and all submissions for it?`,
                            endpoint: `/assignments/${a.id}`,
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                }
                className="assignment"
              >
                <div className={`assignment-banner ${['lavender', 'mint', 'peach', 'sky'][i % 4]}`}>
                  <BookOpen size={36} />
                  <span>{a.subjectName}</span>
                </div>
                <p>{a.description}</p>
                <div className="assignment-meta">
                  <span>
                    <CalendarDays size={16} /> Due {formatDate(a.dueDate)}
                  </span>
                  {!isStudent && (
                    <span>
                      <Users size={16} /> {subs.length}/{total} submitted
                    </span>
                  )}
                </div>

                {isStudent ? (
                  <>
                    <div className="end" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      {subs.length > 0 ? (
                        <a className="text-button" href={subs[0].link} target="_blank" rel="noreferrer">
                          View submitted link <ArrowUpRight size={15} />
                        </a>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        className="primary"
                        onClick={() =>
                          open({
                            title: subs.length ? 'Update submission' : 'Submit assignment',
                            description: 'Paste a shareable HTTP or HTTPS link to your work.',
                            endpoint: '/submissions',
                            fixed: { assignmentId: a.id },
                            initial: { link: subs[0]?.link || '' },
                            fields: [{ name: 'link', label: 'Project / document link', type: 'url' }],
                            submit: 'Submit link',
                          })
                        }
                      >
                        {subs.length ? 'Update link' : 'Submit work'}
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="progress-track">
                      <div style={{ width: `${total ? (subs.length / total) * 100 : 0}%` }} />
                    </div>
                    {subs.length > 0 && (
                      <details>
                        <summary>View submissions ({subs.length})</summary>
                        {subs.map((s) => (
                          <div className="submission" key={s.id}>
                            <span>{s.studentName}</span>
                            <a href={s.link} target="_blank" rel="noreferrer">
                              Open link <ArrowUpRight size={13} />
                            </a>
                          </div>
                        ))}
                      </details>
                    )}
                  </>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Empty text="No assignments published yet" />
      )}
    </>
  );
}
