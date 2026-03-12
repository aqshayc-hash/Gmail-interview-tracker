import React, { useMemo } from 'react';
import { Application } from '../../types';
import { FunnelChart } from '../stats/FunnelChart';
import { ActivityTimeline } from '../stats/ActivityTimeline';
import { StatusBreakdown } from '../stats/StatusBreakdown';
import { addDays, parseISO, isAfter } from 'date-fns';

interface Props {
  applications: Application[];
}

export function StatsView({ applications }: Props) {
  const upcoming = useMemo(() => {
    const now = new Date();
    const cutoff = addDays(now, 14);
    return applications
      .flatMap((a) =>
        a.interviewDates.map((d) => ({
          app: a,
          date: parseISO(d),
          dateStr: d,
        }))
      )
      .filter(({ date }) => isAfter(date, now) && !isAfter(date, cutoff))
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [applications]);

  const total = applications.length;
  const offers = applications.filter((a) => a.status === 'offer').length;
  const active = applications.filter(
    (a) => !['offer', 'rejected', 'withdrawn'].includes(a.status)
  ).length;
  const interviews = applications.filter(
    (a) =>
      a.status === 'interview_scheduled' ||
      a.status === 'interview_completed'
  ).length;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard label="Total Applied" value={total} color="bg-indigo-50 text-indigo-700" />
        <SummaryCard label="Active" value={active} color="bg-blue-50 text-blue-700" />
        <SummaryCard label="Interviews" value={interviews} color="bg-purple-50 text-purple-700" />
        <SummaryCard label="Offers" value={offers} color="bg-emerald-50 text-emerald-700" />
      </div>

      {/* Upcoming interviews */}
      {upcoming.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <h3 className="text-sm font-semibold text-blue-800 mb-3 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Upcoming Interviews (next 14 days)
          </h3>
          <div className="space-y-2">
            {upcoming.map(({ app, dateStr }) => (
              <div key={`${app.id}-${dateStr}`} className="flex items-center gap-3 bg-white rounded-lg px-3 py-2 text-sm">
                <span className="text-blue-600 font-medium w-24 flex-shrink-0">{dateStr}</span>
                <span className="font-medium text-gray-900">{app.company}</span>
                <span className="text-gray-500 truncate">{app.role}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FunnelChart applications={applications} />
        <StatusBreakdown applications={applications} />
      </div>
      <ActivityTimeline applications={applications} />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={`rounded-xl p-4 ${color}`}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm mt-0.5 opacity-80">{label}</p>
    </div>
  );
}
