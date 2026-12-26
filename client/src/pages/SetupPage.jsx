import { useState } from 'react';
import { ChevronRight, Edit3, Trash2 } from 'lucide-react';
import { Action, Card, Header, Table } from '../components/BloomUI.jsx';

const opts = (rows, label = 'name') => rows.map((r) => ({ value: r.id, label: r[label] }));

export function SetupPage({ d, open, confirmDelete }) {
  const [tab, setTab] = useState('Subjects');

  const configs = {
    Departments: {
      title: 'Add department',
      endpoint: '/departments',
      fields: [
        { name: 'code', label: 'Department code', placeholder: 'e.g. ME' },
        { name: 'name', label: 'Department name' },
      ],
    },
    Courses: {
      title: 'Create course',
      endpoint: '/courses',
      fields: [
        { name: 'code', label: 'Course code', placeholder: 'e.g. BTECH-ME' },
        { name: 'name', label: 'Course name' },
        { name: 'departmentId', label: 'Department', type: 'select', options: opts(d.departments) },
        { name: 'durationYrs', label: 'Duration (years)', type: 'number', min: 1, max: 6, step: 1 },
      ],
    },
    Semesters: {
      title: 'Add semester',
      endpoint: '/semesters',
      fields: [
        { name: 'number', label: 'Semester number', type: 'number', min: 1, max: 12, step: 1 },
        { name: 'label', label: 'Label', placeholder: 'e.g. Semester 5' },
      ],
    },
    Classes: {
      title: 'Create class group',
      endpoint: '/classes',
      fields: [
        { name: 'name', label: 'Class name', placeholder: 'e.g. CSE-B' },
        { name: 'section', label: 'Section', placeholder: 'e.g. B' },
        { name: 'courseId', label: 'Course', type: 'select', options: opts(d.courses) },
        { name: 'semesterId', label: 'Semester', type: 'select', options: opts(d.semesters, 'label') },
      ],
    },
    Subjects: {
      title: 'Map subject & faculty',
      endpoint: '/subjects',
      fields: [
        { name: 'name', label: 'Subject name' },
        { name: 'code', label: 'Subject code', placeholder: 'e.g. CS303' },
        { name: 'classGroupId', label: 'Class group', type: 'select', options: opts(d.classes) },
        {
          name: 'facultyId',
          label: 'Assigned faculty',
          type: 'select',
          options: (v) => {
            const cls = d.classes.find((c) => c.id === v.classGroupId);
            return opts(
              d.faculty.filter((f) => f.role === 'FACULTY' && (!cls || f.departmentId === cls.departmentId))
            );
          },
        },
      ],
    },
  };

  const dataMap = {
    Departments: d.departments,
    Courses: d.courses,
    Semesters: d.semesters,
    Classes: d.classes,
    Subjects: d.subjects,
  };

  const endpointMap = {
    Departments: '/departments',
    Courses: '/courses',
    Semesters: '/semesters',
    Classes: '/classes',
    Subjects: '/subjects',
  };

  const delBtn = (r, label) => (
    <button
      type="button"
      className="icon-button del"
      aria-label={`Delete ${label}`}
      onClick={() =>
        confirmDelete({
          title: `Delete ${tab.slice(0, -1).toLowerCase()}?`,
          message: `Permanently delete "${label}"? Dependent records may prevent deletion.`,
          endpoint: `${endpointMap[tab]}/${r.id}`,
        })
      }
    >
      <Trash2 size={16} />
    </button>
  );

  const columns = {
    Departments: [
      ['Code', 'code'],
      ['Department', 'name'],
      ['Action', (r) => delBtn(r, r.name)],
    ],
    Courses: [
      ['Code', 'code'],
      ['Course', 'name'],
      ['Department', 'departmentName'],
      ['Years', 'durationYrs'],
      ['Action', (r) => delBtn(r, r.name)],
    ],
    Semesters: [
      ['Number', 'number'],
      ['Label', 'label'],
      ['Action', (r) => delBtn(r, r.label)],
    ],
    Classes: [
      ['Class', 'name'],
      ['Section', 'section'],
      ['Course', 'courseName'],
      ['Semester', 'semesterLabel'],
      ['Action', (r) => delBtn(r, r.name)],
    ],
    Subjects: [
      ['Code', 'code'],
      ['Subject', 'name'],
      ['Class', 'className'],
      ['Faculty', 'facultyName'],
      [
        'Action',
        (r) => (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="text-button"
              onClick={() =>
                open({
                  title: 'Reassign faculty',
                  endpoint: '/subjects',
                  fixed: { id: r.id, classGroupId: r.classGroupId },
                  initial: { facultyId: r.facultyId },
                  fields: [
                    {
                      name: 'facultyId',
                      label: 'Assigned faculty',
                      type: 'select',
                      options: opts(
                        d.faculty.filter((f) => f.role === 'FACULTY' && f.departmentId === r.departmentId)
                      ),
                    },
                  ],
                })
              }
            >
              <Edit3 size={15} /> Reassign
            </button>
            {delBtn(r, r.name)}
          </div>
        ),
      ],
    ],
  };

  return (
    <>
      <Header
        title="Academic setup"
        subtitle="Build the campus structure and map faculty to subjects (Admin only)."
      >
        <Action onClick={() => open(configs[tab])}>{configs[tab].title}</Action>
      </Header>

      <div className="setup-overview">
        {['Departments', 'Courses', 'Semesters', 'Classes', 'Subjects'].map((t, i) => (
          <button
            type="button"
            key={t}
            onClick={() => setTab(t)}
            className={`setup-tile ${['lavender', 'mint', 'peach', 'sky', 'lavender'][i]}${
              tab === t ? ' selected' : ''
            }`}
          >
            <span>{t}</span>
            <strong>{dataMap[t].length}</strong>
            <ChevronRight size={19} />
          </button>
        ))}
      </div>

      <Card title={tab}>
        <Table rows={dataMap[tab]} columns={columns[tab]} exportName={tab.toLowerCase()} />
      </Card>
    </>
  );
}
