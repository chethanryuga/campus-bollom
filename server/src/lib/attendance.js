/**
 * Calculates attendance percentage: (PRESENT + LATE) / conducted * 100.
 * Returns null when zero classes have been conducted (Rule 3).
 */
export function calculateAttendancePercentage(records) {
  if (!Array.isArray(records) || records.length === 0) {
    return null;
  }
  const attended = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  return Math.round((attended / records.length) * 1000) / 10;
}

export function formatAttendanceStatusLabel(status) {
  if (status === 'PRESENT') return 'Present';
  if (status === 'LATE') return 'Late';
  if (status === 'ABSENT') return 'Absent';
  return status;
}

export function parseAttendanceStatusInput(value) {
  const upper = String(value || '').trim().toUpperCase();
  if (upper === 'PRESENT' || upper === 'ABSENT' || upper === 'LATE') {
    return upper;
  }
  return null;
}
