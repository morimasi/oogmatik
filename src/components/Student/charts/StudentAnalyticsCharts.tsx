import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export interface ProgressDataPoint {
  label: string;
  readingSpeed: number;
  accuracy: number;
}

interface StudentAnalyticsChartsProps {
  data: ProgressDataPoint[];
  title?: string;
}

/**
 * Disleksi dostu pastel yüksek kontrastlı (#4F46E5, #0D9488) gelişim trend grafiği.
 */
export const StudentAnalyticsCharts: React.FC<StudentAnalyticsChartsProps> = ({
  data,
  title = 'Haftalık Gelişim Trendi',
}) => {
  return (
    <div className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-5 font-['Lexend',sans-serif]">
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">{title}</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorSpeed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorAccuracy" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
            <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                fontFamily: 'Lexend, sans-serif',
                fontSize: '12px',
              }}
            />
            <Area
              type="monotone"
              dataKey="readingSpeed"
              name="Okuma Hızı (K/dk)"
              stroke="#4F46E5"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorSpeed)"
            />
            <Area
              type="monotone"
              dataKey="accuracy"
              name="Doğruluk (%)"
              stroke="#0D9488"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#colorAccuracy)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
