export const today = () => new Date().toISOString().slice(0, 10);

export const money = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const formatDate = (v) =>
  v
    ? new Date(`${v}T00:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

export const calcPct = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const attended = rows.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  return Math.round((attended / rows.length) * 1000) / 10;
};

export const initials = (name) =>
  name
    ? name
        .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s*/i, '')
        .split(/\s+/)
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'CB';

export const roleLabels = {
  ADMIN: 'Administrator',
  FACULTY: 'Faculty',
  STUDENT: 'Student',
  COORDINATOR: 'Coordinator',
};

export const statusLabel = (s) => {
  if (s === 'PRESENT') return 'Present';
  if (s === 'LATE') return 'Late';
  if (s === 'ABSENT') return 'Absent';
  return s;
};

export function downloadCsv(rows, filename = 'campusbloom') {
  if (!rows?.length) return;
  const clean = (v) => {
    let s = String(v ?? '');
    if (/^[=+@\-]/.test(s)) s = `'${s}`;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const keys = Object.keys(rows[0]);
  const csv = [
    keys.map(clean).join(','),
    ...rows.map((r) => keys.map((k) => clean(r[k])).join(',')),
  ].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
