import { Avatar, Badge, Card, Header } from '../components/BloomUI.jsx';

export function ProfilePage({ d }) {
  const u = d.user;
  const pct = d.attendanceSummary?.percentage;

  return (
    <>
      <Header title="My profile" subtitle="Your personal institutional information." />
      <Card title="Profile details">
        <div className="profile-top">
          <Avatar name={u.fullName} />
          <div>
            <h2>{u.fullName}</h2>
            <p>{u.email}</p>
            <Badge value={u.role} />
          </div>
        </div>
        <div className="details-grid">
          {[
            ['Registration No', u.regNo],
            ['Department', u.department?.name || 'Not assigned'],
            ['Course', u.course?.name || 'Not assigned'],
            ['Semester', u.semester?.label || 'Not assigned'],
            ['Class group', u.classGroup?.name || 'Not assigned'],
            ['Attendance', pct === null || pct === undefined ? '—' : `${pct}%`],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
