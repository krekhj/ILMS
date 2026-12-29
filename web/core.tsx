import React, { createContext, useContext, useState } from "react";
import { QueryClient, useQuery, useMutation } from "@tanstack/react-query";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  SortingState,
} from "@tanstack/react-table";
import Decimal from "decimal.js";
import { ChevronDown, ChevronUp, ChevronsUpDown, X } from "lucide-react";
export const roles = {
  ADMIN: "Руководство",
  TRADER: "Трейдер (закупщик)",
  SALES: "Менеджер по продажам",
};
export type User = {
  id: number;
  name: string;
  login: string;
  role: keyof typeof roles;
  version: number;
  enabled: boolean;
  lockedUntil: string | null;
  lastLogin: string | null;
};
export type Item = {
  id: number;
  name: string;
  version: number;
  archived: boolean;
};
export type Supplier = Item & {
  region: string;
  inn: string;
  contact: string;
  phone: string;
  email: string;
};
export type Loading = Item & {
  supplierId: number;
  region: string;
  address: string;
};
export type Metric = {
  id?: number;
  name: string;
  unit: string;
  mode: "MAX" | "MIN" | "BAND";
  norm: string;
  tolerance: string;
  min: string | null;
  max: string | null;
};
export type Crop = Item & { metrics: Metric[] };
export type Delivery = Item & { kind: string; country: string };
export type Catalog = {
  suppliers: Supplier[];
  loading: Loading[];
  delivery: Delivery[];
  crops: Crop[];
};
export type Movement = {
  id: number;
  kind: string;
  reason: string;
  at: string;
  actor: { name: string };
  before: string;
  after: string;
  oldPrice: string | null;
  price: string;
  priceDate: string;
  reservedBefore: string;
  reservedAfter: string;
  snapshot: {
    author: string;
    facts: Record<string, string>;
    metrics: Metric[];
    addedPhotos: number;
    supplier: string;
    loading: string;
    crop: string;
  };
};
export type Stock = {
  id: number;
  version: number;
  total: string;
  reserved: string;
  available: string;
  price: string;
  priceDate: string;
  confirmedAt: string;
  stale: boolean;
  loading: Loading & {
    supplier: Pick<Supplier, "id" | "name" | "archived" | "region"> & {
      phone?: string;
    };
  };
  crop: Crop;
  facts: Record<string, string>;
  photos: { id: number }[];
};
export type CardData = Stock & { movements: Movement[] };
export const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 15000 },
    mutations: { retry: false },
  },
});
export class Failure extends Error {
  field?: string;
  token?: string;
  until?: string;
  code?: string;
}
let lastActivity = Date.now();
export const activity = () => lastActivity;
export async function api<T>(
  url: string,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch("/api/" + url, {
    method,
    headers: {
      "X-UOLP": "1",
      ...(form || !body ? {} : { "Content-Type": "application/json" }),
    },
    body: form ? body : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && url !== "auth/login" && url !== "auth/me")
      window.dispatchEvent(new Event("expired"));
    throw Object.assign(new Failure(data.message || "Ошибка запроса"), data);
  }
  lastActivity = Date.now();
  return data;
}
export function useList<T>(path: string, enabled = true) {
  return useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled });
}
export function useSave<T, R>(
  fn: (data: T) => Promise<R>,
  done: (result: R) => void,
) {
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      await client.invalidateQueries({
        predicate: (q) => q.queryKey[0] !== "auth/me",
      });
      done(result);
    },
  });
}
export const Context = createContext<{
  me: User;
  stocks: Stock[];
  catalog: Catalog;
  search: string;
  clear: () => void;
}>(null!);
export const useApp = () => useContext(Context);
export const matches = (query: string, ...values: unknown[]) =>
  values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
export const normalize = (v: string) =>
  v.trim().replace(/\s/g, "").replace(",", ".");
export function fmt(v: string | number | Decimal, digits = 3) {
  try {
    return new Decimal(v)
      .toFixed(digits)
      .replace(".", ",")
      .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  } catch {
    return "—";
  }
}
export const sum = (rows: Stock[]) =>
  fmt(rows.reduce((s, r) => s.plus(r.total), new Decimal(0)));
export const day = (d: string) => d.slice(0, 10).split("-").reverse().join(".");
export const nowDay = () =>
  new Date(Date.now() + 10800000).toISOString().slice(0, 10);
export const stamp = (d: string) =>
  new Date(d).toLocaleString("ru-RU", {
    timeZone: "Europe/Moscow",
    dateStyle: "short",
    timeStyle: "short",
  });
export function ErrorBox({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <div role="alert" className="notice error">
      {error instanceof TypeError
        ? "Нет связи с сервером. Повторите попытку."
        : error.message}
    </div>
  );
}
type Node = React.ReactNode;
export function Heading({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: Node;
}) {
  return (
    <header>
      <div>
        <h1>{title}</h1>
        {hint && <p>{hint}</p>}
      </div>
      <div className="actions">{children}</div>
    </header>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: Node;
}) {
  return (
    <div
      className="overlay"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <section
        className="panel modal"
        role="dialog"
        aria-modal
        aria-label={title}
      >
        <div className="between">
          <h2>{title}</h2>
          <button
            type="button"
            className="link"
            aria-label="Закрыть"
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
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
export function Options({ items }: { items: Pick<Item, "id" | "name">[] }) {
  return (
    <>
      {items.map((i) => (
        <option key={i.id} value={i.id}>
          {i.name}
        </option>
      ))}
    </>
  );
}
