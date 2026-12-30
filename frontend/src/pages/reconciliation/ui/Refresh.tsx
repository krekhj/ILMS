import { caption, path, Stale, Stock, sum, useStocks } from "@/entities/stock";
import { Adjustment } from "@/features/adjust-stock";
import { useConfirmStock } from "@/features/confirm-stock";
import { day, fmt, matches, useSearch } from "@/shared/lib";
import { ErrorBox, Grid, Heading } from "@/shared/ui";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
export function Refresh() {
  const stocks = useStocks(),
    search = useSearch();
  const [params] = useSearchParams();
  const [current, select] = useState<Stock>();
  const rows = stocks
    .filter(
      (r) => r.stale && matches(search, caption(r), r.loading.supplier.phone),
    )
    .sort((a, b) => a.confirmedAt.localeCompare(b.confirmedAt));
  const confirm = useConfirmStock();
  return (
    <>
      <Heading
        title="Требуют актуализации"
        hint="Остатки, которые не подтверждались более 7 дней. Свяжитесь с поставщиком и подтвердите или уменьшите остаток."
      />
      <div className="notice warn">
        <b>
          Позиций · {rows.length}　{sum(rows)} т
        </b>
        <small>
          Поставщик мог продать товар третьим лицам. Увеличить остаток можно
          только через пополнение.
        </small>
      </div>
      <ErrorBox error={confirm.error} />
      <Grid
        rows={rows}
        cols={[
          [
            "Поставщик",
            (r) => r.loading.supplier.name,
            (r) => r.loading.supplier.name,
          ],
          ["Контакт", (r) => r.loading.supplier.phone || "—"],
          ["Точка погрузки", (r) => r.loading.name, (r) => r.loading.name],
          [
            "Товар",
            (r) => (
              <Link
                className={
                  params.get("stock") === String(r.id) ? "tag ok" : "item"
                }
                to={path(r)}
              >
                {r.crop.name}
              </Link>
            ),
          ],
          ["Остаток, т", (r) => <b>{fmt(r.total)}</b>, (r) => +r.total],
          [
            "Подтверждение",
            (r) => (
              <>
                <Stale row={r} /> {day(r.confirmedAt)}
              </>
            ),
            (r) => r.confirmedAt,
          ],
          [
            "Действия",
            (r) => (
              <div className="actions">
                <button
                  disabled={confirm.isPending}
                  onClick={() => confirm.mutate(r)}
                >
                  Подтвердить
                </button>
                <button className="link" onClick={() => select(r)}>
                  Корректировать
                </button>
              </div>
            ),
          ],
        ]}
      />
      {current && <Adjustment row={current} close={() => select(undefined)} />}
    </>
  );
}
