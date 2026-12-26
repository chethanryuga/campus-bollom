import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates.jsx';

export function ClassesPage() {
  const [classGroups, setClassGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchClasses = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiRequest('/dashboard/coordinator-overview');
      setClassGroups(res.classGroups || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  if (loading) return <LoadingState message="Loading class groups..." />;
  if (error) return <ErrorState message={error} onRetry={fetchClasses} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Class Groups</h1>
        <p className="mt-1 text-sm text-slate-500">
          Accessible to <code>ADMIN</code> and <code>COORDINATOR</code> roles only.
        </p>
      </div>

      {classGroups.length === 0 ? (
        <EmptyState title="No class groups yet" description="Run the database seed script to create demo classes." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {classGroups.map((cg) => (
            <div key={cg.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{cg.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {cg.course.name} ({cg.course.code}) · {cg.semester.label}
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  Sec {cg.section}
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-600">
                Enrolled students:{' '}
                <strong className="tabular-nums text-slate-900">{cg._count.students}</strong>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
