import { day } from "@/shared/lib";
import { Clock3 } from "lucide-react";
import { days } from "../lib/stock";
import { Stock } from "../model/types";
export function Stale({ row }: { row: Stock }) {
  const n = days(row);
  return row.stale ? (
    <span className="tag warn">
      <Clock3 />
      {n}{" "}
      {n % 10 === 1 && n % 100 !== 11
        ? "день"
        : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
          ? "дня"
          : "дней"}
    </span>
  ) : (
    day(row.confirmedAt)
  );
}
