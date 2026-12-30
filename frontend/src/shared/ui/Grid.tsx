import {
  SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "lucide-react";
import React, { useState } from "react";
type Node = React.ReactNode;
type Col<T> = [
  string,
  (row: T) => Node,
  ((row: T) => string | number)?,
  string?,
];
export function Grid<T extends { id: number }>({
  rows,
  cols,
  footer,
}: {
  rows: T[];
  cols: Col<T>[];
  footer?: Node;
}) {
  const [sorting, set] = useState<SortingState>([]);
  const table = useReactTable<T>({
    data: rows,
    columns: cols.map(([header, render, sort], i) => ({
      id: String(i),
      header,
      accessorFn: sort ?? (() => ""),
      enableSorting: !!sort,
      cell: (ctx) => render(ctx.row.original),
    })),
    state: { sorting },
    onSortingChange: set,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (r) => String(r.id),
  });
  return (
    <div className="table">
      <table>
        <thead>
          {table.getHeaderGroups().map((g) => (
            <tr key={g.id}>
              {g.headers.map((h, i) => {
                const direction = h.column.getIsSorted();
                const Indicator =
                  direction === "asc"
                    ? ChevronUp
                    : direction === "desc"
                      ? ChevronDown
                      : ChevronsUpDown;
                return (
                  <th
                    key={h.id}
                    className={cols[i][3]}
                    aria-sort={
                      direction === "asc"
                        ? "ascending"
                        : direction === "desc"
                          ? "descending"
                          : undefined
                    }
                  >
                    {h.column.getCanSort() ? (
                      <button
                        type="button"
                        className="sort"
                        onClick={h.column.getToggleSortingHandler()}
                      >
                        {cols[i][0]}
                        <Indicator aria-hidden="true" />
                      </button>
                    ) : (
                      cols[i][0]
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id}>
              {r.getVisibleCells().map((c, i) => (
                <td key={c.id} className={cols[i][3]}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty">По выбранным условиям данных нет</div>
      )}
      {footer && <footer>{footer}</footer>}
    </div>
  );
}
