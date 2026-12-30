import styles from "./Directories.module.css";
import { deliveryKinds, Kind, Row, tabs, useCatalog } from "@/entities/catalog";

import { CatalogEditor } from "@/features/edit-catalog";
import { matches, useSearch } from "@/shared/lib";
import { Heading, Options } from "@/shared/ui";
import { CatalogTable } from "@/widgets/catalog-table";
import { useState } from "react";
import { Navigate, NavLink, useParams } from "react-router-dom";
export function Directories() {
  const type = useParams().type as Kind;
  const catalog = useCatalog(),
    search = useSearch();
  const [selected, select] = useState<number | null | undefined>(),
    [archive, toggle] = useState(false),
    [filter, set] = useState("");
  if (!Object.hasOwn(tabs, type)) return <Navigate to="/catalog/suppliers" />;
  const visible = (r: Row) =>
    (archive || !r.archived) && matches(search, ...Object.values(r));
  const crops = catalog.crops.filter(visible);
  const row =
    selected === null
      ? null
      : catalog[type].find((r) => r.id === selected) ||
        (type === "crops" ? crops[0] : undefined);
  const add = (
    <button className="primary" onClick={() => select(null)}>
      {type === "crops"
        ? "+ Товар"
        : type === "suppliers"
          ? "Добавить"
          : "Добавить точку"}
    </button>
  );
  const arch = (
    <button
      className={"chip " + (archive ? "chosen" : "")}
      onClick={() => toggle(!archive)}
    >
      {archive ? "Скрыть архив" : "Показать архив"}
    </button>
  );
  return (
    <>
      <Heading
        title="Справочники"
        hint="Записи справочников подставляются во все операции системы."
      />
      <div className={styles.tabs}>
        {Object.entries(tabs).map(([key, title]) => (
          <NavLink key={key} to={"/catalog/" + key}>
            {title}
          </NavLink>
        ))}
      </div>
      <div
        className={
          type === "crops" ? "crop-layout" : row !== undefined ? "split" : ""
        }
      >
        <div>
          {type === "crops" ? (
            <>
              <div className="panel crop-menu">
                <div className="between">
                  <h2>Товары · {crops.length}</h2>
                  {add}
                </div>
                {crops.map((c) => (
                  <button
                    key={c.id}
                    className={row?.id === c.id ? "active" : ""}
                    onClick={() => select(c.id)}
                  >
                    {c.name}
                    {c.archived ? " · Архив" : ""}
                    <small>{c.metrics.length} пок.</small>
                  </button>
                ))}
              </div>
              {arch}
            </>
          ) : (
            <>
              <div className="actions wrap filters">
                {type === "suppliers" && (
                  <select
                    aria-label="Регион"
                    value={filter}
                    onChange={(e) => set(e.target.value)}
                  >
                    <option value="">Все регионы</option>
                    {[...new Set(catalog.suppliers.map((s) => s.region))].map(
                      (r) => (
                        <option key={r}>{r}</option>
                      ),
                    )}
                  </select>
                )}
                {type === "loading" && (
                  <select
                    aria-label="Поставщик"
                    value={filter}
                    onChange={(e) => set(e.target.value)}
                  >
                    <option value="">Все поставщики</option>
                    <Options items={catalog.suppliers} />
                  </select>
                )}
                {type === "delivery" &&
                  ["", ...deliveryKinds].map((k) => (
                    <button
                      key={k}
                      className={"chip " + (filter === k ? "chosen" : "")}
                      onClick={() => set(k)}
                    >
                      {k || "Все"} ·{" "}
                      {
                        catalog.delivery.filter(
                          (r) => visible(r) && (!k || k === r.kind),
                        ).length
                      }
                    </button>
                  ))}
                {arch}
                {add}
              </div>
              <CatalogTable
                type={type}
                filter={filter}
                visible={visible}
                select={select}
              />
            </>
          )}
        </div>
        {row !== undefined && (
          <CatalogEditor
            key={row?.id + "-" + row?.version}
            row={row}
            type={type}
            close={(id) => select(id)}
          />
        )}
      </div>
    </>
  );
}
