import React from 'react';
import { motion } from 'framer-motion';

export interface StudentAGGridProps<TData> {
  data: TData[];
  columns: { field: string; headerName: string; width?: number }[];
  height?: number;
}

export function StudentAGGrid<TData>({ data, columns, height = 320 }: StudentAGGridProps<TData>) {
  return (
    <div className="w-full overflow-auto rounded-lg border border-[var(--border-color)]" style={{ maxHeight: height }}>
      <table className="w-full text-left text-[12px]">
        <thead className="sticky top-0 bg-[var(--bg-secondary)]">
          <tr>
            {columns.map((col) => (
              <th
                key={col.field}
                className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]"
                style={col.width ? { width: col.width } : undefined}
              >
                {col.headerName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <motion.tr
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, duration: 0.25 }}
              className="border-t border-[var(--border-color)] hover:bg-[var(--bg-paper)] transition-colors"
            >
              {columns.map((col) => (
                <td key={col.field} className="px-3 py-2 text-[var(--text-primary)]">
                  {String((row as Record<string, unknown>)[col.field] ?? '')}
                </td>
              ))}
            </motion.tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-6 text-center text-[var(--text-muted)]">
                Veri yok
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default StudentAGGrid;
