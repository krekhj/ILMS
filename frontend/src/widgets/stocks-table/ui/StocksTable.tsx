import { path, Stale, Stock, sum } from "@/entities/stock";
import { day, fmt } from "@/shared/lib";
import { Grid } from "@/shared/ui";
import { Link } from "react-router-dom";
export function StocksTable({
  rows,
  count,
  write,
}: {
  rows: Stock[];
  count: number;
  write: boolean;
}) {
  return (
    <Grid
      rows={rows}
      footer={
        <>
          <span>
            Показано {rows.length} из {count}
          </span>
          <b>Итого　{sum(rows)} т</b>
        </>
      }
      cols={[
        [
          "Товар",
          (r) => (
            <Link className="item" to={path(r)}>
              {r.crop.name}
            </Link>
          ),
          (r) => r.crop.name,
        ],
        [
          "Поставщик",
          (r) => (
            <>
              {r.loading.supplier.name}
              <small>{r.loading.supplier.region}</small>
            </>
          ),
          (r) => r.loading.supplier.name,
        ],
        ["Точка погрузки", (r) => r.loading.name, (r) => r.loading.name],
        ["Остаток, т", (r) => fmt(r.total), (r) => +r.total, "num"],
        ["Резерв, т", (r) => fmt(r.reserved), (r) => +r.reserved, "num"],
        [
          "Доступно, т",
          (r) => fmt(r.available),
          (r) => +r.available,
          "num available",
        ],
        ["Цена, ₽/т", (r) => fmt(r.price, 2), (r) => +r.price, "num"],
        ["Дата цены", (r) => day(r.priceDate), (r) => r.priceDate],
        ["Подтверждён", (r) => <Stale row={r} />, (r) => r.confirmedAt],
        [
          "Действия",
          (r) => (
            <Link to={r.stale && write ? "/refresh?stock=" + r.id : path(r)}>
              {r.stale && write ? "Актуализировать" : "Открыть остаток"} ›
            </Link>
          ),
        ],
      ]}
    />
  );
}
