import { useState } from 'react';
import { Clock, Edit3, Trash2 } from 'lucide-react';
import { Action, Card, Header } from '../components/BloomUI.jsx';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function TimetablePage({ d, open, confirmDelete }) {
  const [day, setDay] = useState('All');
  const isAdmin = d.user.role === 'ADMIN';

  const slotModal = (slot) => ({
    title: slot ? 'Edit timetable slot' : 'Schedule timetable slot',
    description: 'Server automatically rejects overlapping class, faculty, or room slots.',
    endpoint: '/timetable',
    fixed: slot ? { id: slot.id } : {},
    initial: slot
      ? {
          subjectId: slot.subjectId,
          day: slot.day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          room: slot.room,
        }
      : { day: 'Monday', startTime: '09:00', endTime: '10:00' },
    fields: [
      {
        name: 'subjectId',
        label: 'Subject',
        type: 'select',
        options: d.subjects.map((s) => ({ value: s.id, label: `${s.name} (${s.className})` })),
      },
      { name: 'day', label: 'Day', type: 'select', options: days },
      { name: 'startTime', label: 'Start time', type: 'time' },
      { name: 'endTime', label: 'End time', type: 'time' },
      { name: 'room', label: 'Room / lab' },
    ],
  });

  return (
    <>
      <Header title="Timetable" subtitle="Conflict-checked weekly classroom schedule.">
        {isAdmin && <Action onClick={() => open(slotModal())}>Add slot</Action>}
      </Header>

      <div className="day-filter">
        {['All', ...days].map((t) => (
          <button type="button" className={t === day ? 'active' : ''} onClick={() => setDay(t)} key={t}>
            {t === 'All' ? 'All days' : t.slice(0, 3)}
          </button>
        ))}
      </div>

      <div className="schedule-grid">
        {days
          .filter((t) => day === 'All' || day === t)
          .map((t, i) => {
            const slots = d.timetable.filter((s) => s.day === t);
            return (
              <Card key={t} title={t} extra={<span className="tiny muted">{slots.length} slots</span>}>
                <div className="slots">
                  {slots.length ? (
                    slots.map((s, j) => (
                      <div className={`slot ${['lavender', 'mint', 'peach', 'sky'][(i + j) % 4]}`} key={s.id}>
                        <span>
                          <Clock size={14} /> {s.startTime} – {s.endTime}
                        </span>
                        <strong>{s.subjectName}</strong>
                        <small>
                          {s.className} · {s.room}
                        </small>
                        <small>{s.facultyName}</small>
                        {isAdmin && (
                          <div className="slot-actions">
                            <button type="button" className="text-button" onClick={() => open(slotModal(s))}>
                              <Edit3 size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="text-button del"
                              onClick={() =>
                                confirmDelete({
                                  title: 'Delete timetable slot?',
                                  message: `Remove ${s.subjectName} (${s.day} ${s.startTime})?`,
                                  endpoint: `/timetable/${s.id}`,
                                })
                              }
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="no-slot">No classes scheduled</div>
                  )}
                </div>
              </Card>
            );
          })}
      </div>
    </>
  );
}
