import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Action, Avatar, Badge, Header, Table } from '../components/BloomUI.jsx';

const options = (rows, label = 'name') => rows.map((r) => ({ value: r.id, label: r[label] }));

export function PeoplePage({ d, open, confirmDelete }) {
  const [tab, setTab] = useState('Students');
  const isAdmin = d.user.role === 'ADMIN';

  const openAdd = () =>
    open({
      title: `Add ${tab === 'Students' ? 'student' : 'faculty member'}`,
      endpoint: '/users',
      initial: { role: tab === 'Students' ? 'STUDENT' : 'FACULTY' },
      fields: [
        { name: 'fullName', label: 'Full name' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'regNo', label: 'Registration number' },
        { name: 'password', label: 'Temporary password', type: 'password', placeholder: 'Min 8 characters' },
        {
          name: 'role',
          label: 'Role',
          type: 'select',
          options:
            tab === 'Students'
              ? [{ value: 'STUDENT', label: 'Student' }]
              : [
                  { value: 'FACULTY', label: 'Faculty' },
                  { value: 'COORDINATOR', label: 'Coordinator' },
                ],
        },
        { name: 'departmentId', label: 'Department', type: 'select', options: options(d.departments) },
        {
          name: 'classGroupId',
          label: 'Class group',
          type: 'select',
          options: (v) =>
            options(d.classes.filter((c) => c.departmentId === v.departmentId)),
          show: (v) => v.role === 'STUDENT',
        },
      ],
    });

  const rows = tab === 'Students' ? d.students : d.faculty;

  return (
    <>
      <Header title="Campus people" subtitle="Manage student and faculty profiles and registrations.">
        {isAdmin && <Action onClick={openAdd}>Add {tab === 'Students' ? 'student' : 'faculty'}</Action>}
      </Header>

      <div className="tabs">
        {['Students', 'Faculty'].map((t) => (
          <button type="button" key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t} <span>{t === 'Students' ? d.students.length : d.faculty.length}</span>
          </button>
        ))}
      </div>

      <Table
        rows={rows}
        exportName={tab.toLowerCase()}
        exportRows={(list) =>
          list.map((r) => ({
            Name: r.name,
            Email: r.email,
            RegNo: r.regNo,
            Role: r.role,
            Department: r.departmentName,
            Class: r.className || '—',
          }))
        }
        columns={[
          [
            'Name',
            (r, i) => (
              <div className="person">
                <Avatar name={r.name} index={i} />
                <div>
                  <strong>{r.name}</strong>
                  <small>{r.email}</small>
                </div>
              </div>
            ),
          ],
          ['Registration', 'regNo'],
          ['Department', 'departmentName'],
          [tab === 'Students' ? 'Class' : 'Role', tab === 'Students' ? 'className' : (r) => <Badge value={r.role} />],
          ...(isAdmin
            ? [
                [
                  'Action',
                  (r) =>
                    r.id !== d.user.id ? (
                      <button
                        type="button"
                        className="icon-button del"
                        aria-label={`Delete ${r.name}`}
                        onClick={() =>
                          confirmDelete({
                            title: 'Delete user?',
                            message: `Remove ${r.name} (${r.regNo}) permanently from the database?`,
                            endpoint: `/users/${r.id}`,
                          })
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    ) : (
                      <span className="muted tiny">You</span>
                    ),
                ],
              ]
            : []),
        ]}
      />
    </>
  );
}
