import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Application, STATUS_COLORS } from '../../types';

// Pipeline stages in order (exclude 'withdrawn')
const PIPELINE: Array<{ status: Application['status']; label: string }> = [
  { status: 'applied', label: 'Applied' },
  { status: 'phone_screen', label: 'Phone Screen' },
  { status: 'interview_scheduled', label: 'Scheduled' },
  { status: 'interview_completed', label: 'Interviewed' },
  { status: 'offer', label: 'Offer' },
];

interface Props {
  applications: Application[];
}

export function FunnelChart({ applications }: Props) {
  const data = PIPELINE.map(({ status, label }) => ({
    name: label,
    count: applications.filter((a) => a.status === status).length,
    status,
  }));

  if (applications.length === 0) {
    return <EmptyState message="No application data yet" />;
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Application Pipeline</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} layout="vertical" margin={{ left: 20, right: 20 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={90} />
          <Tooltip
            formatter={(value: number) => [value, 'Applications']}
            contentStyle={{ fontSize: 12 }}
          />
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            {data.map((entry) => (
              <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Rejection & offer stats */}
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Stat
          label="Offer Rate"
          value={rate(applications, 'offer')}
          color="text-emerald-600"
        />
        <Stat
          label="Rejection Rate"
          value={rate(applications, 'rejected')}
          color="text-red-500"
        />
        <Stat
          label="In Progress"
          value={`${applications.filter((a) => !['offer', 'rejected', 'withdrawn'].includes(a.status)).length}`}
          color="text-blue-600"
          isNumber
        />
      </div>
    </div>
  );
}

function rate(apps: Application[], status: Application['status']): string {
  if (apps.length === 0) return '0%';
  return `${Math.round((apps.filter((a) => a.status === status).length / apps.length) * 100)}%`;
}

function Stat({ label, value, color, isNumber }: { label: string; value: string; color: string; isNumber?: boolean }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-center h-48 text-gray-400 text-sm">
      {message}
    </div>
  );
}
