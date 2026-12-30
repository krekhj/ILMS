import styles from "./Stocks.module.css";
import { caption, useStocks } from "@/entities/stock";
import { useUser } from "@/entities/user";
import { day, decimalValue, matches, useSearch } from "@/shared/lib";
import { Heading, Options } from "@/shared/ui";
import { StocksTable } from "@/widgets/stocks-table";
import { CalendarDays, Check, Clock3, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
export function Stocks() {
  const stocks = useStocks(),
    me = useUser(),
    search = useSearch();
  const [params, setParams] = useSearchParams();
  const [crop, setCrop] = useState(""),
    [supplier, setSupplier] = useState(""),
    [loading, setLoading] = useState(params.get("loading") || ""),
    [positive, hide] = useState(!loading),
    [stale, only] = useState(false),
    [dates, open] = useState(false);
  const [from, start] = useState(""),
    [to, end] = useState("");
  const write = me.role !== "SALES";
  const select = (key: "crop" | "supplier" | "loading") => [
    ...new Map(
      stocks.map((s) => {
        const r = key === "supplier" ? s.loading.supplier : s[key];
        return [r.id, r];
      }),
    ).values(),
  ];
  const invalid = !!from && !!to && from > to;
  const rows = stocks.filter(
    (r) =>
      (!crop || r.crop.id === +crop) &&
      (!supplier || r.loading.supplierId === +supplier) &&
      (!loading || r.loading.id === +loading) &&
      (!positive || decimalValue(r.total).gt(0)) &&
      (!stale || r.stale) &&
      matches(search, caption(r), r.loading.supplier.region) &&
      (!from || r.priceDate.slice(0, 10) >= from) &&
      (!to || r.priceDate.slice(0, 10) <= to),
  );
  return (
    <>
      <Heading
        title="Остатки"
        hint="Остатки по культуре, поставщику и точке погрузки."
      >
        <button onClick={() => open(!dates)}>
          <CalendarDays />
          Дата закупочной цены ·{" "}
          {from || to
            ? (from ? day(from) : "…") + " – " + (to ? day(to) : "…")
            : "весь период"}
        </button>
        {write && (
          <Link className="primary button" to="/stocks/new">
            <Plus />
            Добавить позицию
          </Link>
        )}
      </Heading>
      {dates && (
        <div className="actions filters">
          <label>
            С даты
            <input
              type="date"
              value={from}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            По дату
            <input
              type="date"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </label>
          <button
            onClick={() => {
              start("");
              end("");
              open(false);
            }}
          >
            Сбросить
          </button>
          {invalid && (
            <span className="red">
              Дата начала периода не может быть позже даты окончания
            </span>
          )}
        </div>
      )}
      <div className={"actions filters " + styles.stockFilters}>
        <select
          aria-label="Товар"
          value={crop}
          onChange={(e) => setCrop(e.target.value)}
        >
          <option value="">Все товары</option>
          <Options items={select("crop")} />
        </select>
        <select
          aria-label="Поставщик"
          value={supplier}
          onChange={(e) => {
            setSupplier(e.target.value);
            setLoading("");
          }}
        >
          <option value="">Все поставщики</option>
          <Options items={select("supplier")} />
        </select>
        <select
          aria-label="Точка погрузки"
          value={loading}
          onChange={(e) => {
            setLoading(e.target.value);
            setParams({});
          }}
        >
          <option value="">Все точки погрузки</option>
          <Options
            items={select("loading").filter(
              (l) =>
                !supplier || ("supplierId" in l && l.supplierId === +supplier),
            )}
          />
        </select>
        <button
          className={"chip " + (positive ? "chosen" : "")}
          onClick={() => hide(!positive)}
        >
          {positive && <Check />}Только ненулевые
        </button>
        {write && (
          <button
            className={"chip " + (stale ? "chosen" : "")}
            onClick={() => only(!stale)}
          >
            <Clock3 />
            Требуют актуализации · {stocks.filter((r) => r.stale).length}
          </button>
        )}
      </div>
      {!invalid && (
        <StocksTable rows={rows} count={stocks.length} write={write} />
      )}
    </>
  );
}
