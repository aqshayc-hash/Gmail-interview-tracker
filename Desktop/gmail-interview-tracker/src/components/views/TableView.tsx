import React, { useState, useMemo } from 'react';
import { Application, ApplicationStatus, FilterState, STATUS_LABELS, STATUS_COLORS } from '../../types';

interface Props {
  applications: Application[];
  filters: FilterState;
  onEdit: (app: Application) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: ApplicationStatus) => void;
}

type SortKey = 'company' | 'role' | 'status' | 'dateApplied' | 'lastUpdated';
type SortDir = 'asc' | 'desc';

export function TableView({ applications, filters, onEdit, onDelete, onStatusChange }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('lastUpdated');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      if (filters.status !== 'all' && app.status !== filters.status) return false;
      if (filters.company && app.company !== filters.company) return false;
      if (filters.tag && !app.tags.includes(filters.tag)) return false;
      if (filters.keyword) {
        const kw = filters.keyword.toLowerCase();
        if (
          !app.company.toLowerCase().includes(kw) &&
          !app.role.toLowerCase().includes(kw) &&
          !app.notes.toLowerCase().includes(kw) &&
          !app.tags.some((t) => t.includes(kw))
        )
          return false;
      }
      return true;
    });
  }, [applications, filters]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      const cmp = String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <span className="text-gray-300 ml-1">↕</span>;
    return <span className="text-blue-500 ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  }

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400">
        <svg className="w-12 h-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-lg font-medium">No applications found</p>
        <p className="text-sm mt-1">Add your first application or adjust your filters.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {([
              ['company', 'Company'],
              ['role', 'Role'],
              ['status', 'Status'],
              ['dateApplied', 'Applied'],
              ['lastUpdated', 'Updated'],
            ] as [SortKey, string][]).map(([key, label]) => (
              <th
                key={key}
                onClick={() => toggleSort(key)}
                className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none whitespace-nowrap"
              >
                {label}
                <SortIcon col={key} />
              </th>
            ))}
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Tags
            </th>
            <th className="px-4 py-3 w-20" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {sorted.map((app) => (
            <tr key={app.id} className="hover:bg-gray-50 group">
              <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                {app.company}
              </td>
              <td className="px-4 py-3 text-gray-700 max-w-xs truncate">
                {app.role}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <select
                  value={app.status}
                  onChange={(e) => onStatusChange(app.id, e.target.value as ApplicationStatus)}
                  className="text-xs px-2 py-1 rounded-full font-medium border-0 focus:ring-2 focus:ring-offset-1"
                  style={{
                    backgroundColor: STATUS_COLORS[app.status] + '20',
                    color: STATUS_COLORS[app.status],
                  }}
                >
                  {Object.entries(STATUS_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>{label}</option>
                  ))}
                </select>
              </td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                {formatDate(app.dateApplied)}
              </td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                {formatDate(app.lastUpdated)}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {app.tags.map((t) => (
                    <span key={t} className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full text-xs">
                      #{t}
                    </span>
                  ))}
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEdit(app)}
                    className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-md"
                    title="Edit"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  {confirmDelete === app.id ? (
                    <>
                      <button
                        onClick={() => { onDelete(app.id); setConfirmDelete(null); }}
                        className="p-1.5 hover:bg-red-50 text-red-600 rounded-md text-xs font-medium"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="p-1.5 hover:bg-gray-100 text-gray-500 rounded-md text-xs"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(app.id)}
                      className="p-1.5 hover:bg-red-50 text-red-600 rounded-md"
                      title="Delete"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 py-2 text-xs text-gray-400 border-t">
        {sorted.length} of {applications.length} applications
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch {
    return iso;
  }
}
