import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusStates.jsx';

export function AdminConsolePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await apiRequest('/dashboard/admin-overview');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  if (loading) return <LoadingState message="Loading admin overview..." />;
  if (error) return <ErrorState message={error} onRetry={fetchOverview} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Console</h1>
        <p className="mt-1 text-sm text-slate-500">
          Protected route (`ADMIN` role enforced on server). Active accounts:{' '}
          <strong className="text-slate-900">{data.activeUsers}</strong>
        </p>
      </div>

      {data.departments.length === 0 ? (
        <EmptyState title="No departments found" description="Seed the database to populate departments." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Department Name</th>
                <th className="px-6 py-3 text-right">Courses</th>
                <th className="px-6 py-3 text-right">Users</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.departments.map((dept) => (
                <tr key={dept.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-semibold text-indigo-600">
                    {dept.code}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-900">{dept.name}</td>
                  <td className="px-6 py-4 text-right tabular-nums text-slate-600">
                    {dept._count.courses}
                  </td>
                  <td className="px-6 py-4 text-right tabular-nums text-slate-600">
                    {dept._count.users}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
