import React, { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Application, ALL_STATUSES, STATUS_LABELS, STATUS_COLORS } from '../../types';

interface Props {
  applications: Application[];
}

export function StatusBreakdown({ applications }: Props) {
  const data = useMemo(() => {
    return ALL_STATUSES
      .map((s) => ({
        name: STATUS_LABELS[s],
        value: applications.filter((a) => a.status === s).length,
        status: s,
      }))
      .filter((d) => d.value > 0);
  }, [applications]);

  if (applications.length === 0 || data.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-center h-48 text-gray-400 text-sm">
        No application data yet
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Status Distribution</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry) => (
              <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [value, name]}
            contentStyle={{ fontSize: 12 }}
          />
          <Legend
            formatter={(value) => <span style={{ fontSize: 12 }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
