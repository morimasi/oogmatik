import React, { useMemo } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

export interface StudentAGGridProps<TData> {
  data: TData[];
  columns: ColDef<TData>[];
  height?: number;
}

export function StudentAGGrid<TData>({ data, columns, height = 320 }: StudentAGGridProps<TData>) {
  const defaultColDef = useMemo(() => ({ sortable: true, filter: true, resizable: true }), []);
  return (
    <div className="ag-theme-alpine dark:ag-theme-alpine-dark w-full" style={{ height }}>
      <AgGridReact rowData={data} columnDefs={columns} defaultColDef={defaultColDef} />
    </div>
  );
}

export default StudentAGGrid;
