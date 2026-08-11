import React from 'react';

interface Column<T> {
  header: string;
  accessor: (row: T) => React.ReactNode;
  className?: string;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string | number;
}

export function Table<T>({ columns, data, keyExtractor }: TableProps<T>) {
  return (
    <div className="w-full overflow-x-auto rounded-3xl border border-neutral-200 dark:border-neutral-850 bg-neutral-50/50 dark:bg-neutral-950/20 backdrop-blur-md transition-colors duration-200">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-neutral-100/60 dark:bg-neutral-950/60 border-b border-neutral-200 dark:border-neutral-850 text-[10px] font-extrabold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest transition-colors duration-200">
            {columns.map((col, idx) => (
              <th key={idx} className={`px-6 py-4.5 ${col.className || ''}`}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-900">
          {data.map((row) => (
            <tr key={keyExtractor(row)} className="hover:bg-neutral-100/40 dark:hover:bg-neutral-900/30 text-sm text-neutral-700 dark:text-neutral-300 transition-all duration-150">
              {columns.map((col, idx) => (
                <td key={idx} className={`px-6 py-4.5 whitespace-nowrap ${col.className || ''}`}>
                  {col.accessor(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default Table;
