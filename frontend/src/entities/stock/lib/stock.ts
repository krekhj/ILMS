import { fmt } from "@/shared/lib";
import Decimal from "decimal.js";
import { Stock } from "../model/types";
export const sum = (rows: Stock[]) =>
  fmt(rows.reduce((s, r) => s.plus(r.total), new Decimal(0)));
export const path = (s: Stock) => "/stocks/" + s.id;
export const days = (s: Stock) =>
  Math.floor((Date.now() - Date.parse(s.confirmedAt)) / 86400000);
export const caption = (s: Stock) =>
  [s.loading.supplier.name, s.loading.name, s.crop.name].join(" · ");
