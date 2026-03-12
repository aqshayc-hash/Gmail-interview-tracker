import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { subWeeks, startOfWeek, format, isAfter, isBefore } from 'date-fns';
import { Application } from '../../types';

const WEEKS = 12;

interface Props {
  applications: Application[];
}

export function ActivityTimeline({ applications }: Props) {
  const data = useMemo(() => {
    const now = new Date();
    const weeks = Array.from({ length: WEEKS }, (_, i) => {
      const start = startOfWeek(subWeeks(now, WEEKS - 1 - i));
      const end = startOfWeek(subWeeks(now, WEEKS - 2 - i));
      return { start, end, label: format(start, 'MMM d') };
    });

    return weeks.map(({ start, end, label }) => ({
      week: label,
      count: applications.filter((a) => {
        const d = new Date(a.dateApplied);
        return !isNaN(d.getTime()) && !isBefore(d, start) && isBefore(d, end);
      }).length,
    }));
  }, [applications]);

  if (applications.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-center h-48 text-gray-400 text-sm">
        No application data yet
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">
        Applications per Week (Last {WEEKS} weeks)
      </h3>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ left: 0, right: 10 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="week"
            tick={{ fontSize: 11 }}
            interval={2}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip
            formatter={(value: number) => [value, 'Applications']}
            contentStyle={{ fontSize: 12 }}
          />
          <Line
            type="monotone"
            dataKey="count"
            stroke="#6366f1"
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
