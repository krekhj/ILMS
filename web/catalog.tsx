import { useState } from "react";
import { Link, NavLink, useParams, Navigate } from "react-router-dom";
import { useFieldArray, useForm } from "react-hook-form";
import { Trash2 } from "lucide-react";
import {
  api,
  Catalog,
  Crop,
  Delivery,
  ErrorBox,
  Failure,
  Grid,
  Heading,
  Loading,
  matches,
  Metric,
  Modal,
  normalize,
  Options,
  sum,
  Supplier,
  useApp,
  useSave,
} from "./core";
const tabs = {
  suppliers: "Поставщики",
  loading: "Точки погрузки",
  delivery: "Точки доставки",
  crops: "Номенклатура",
};
const titles = {
  suppliers: "Новый поставщик",
  loading: "Новая точка погрузки",
  delivery: "Новая точка доставки",
  crops: "Новый товар",
};
const kinds = [
  "Погранпереход ж/д",
  "Погранпереход авто",
  "Ж/д станция",
  "Станция за границей",
  "Морской порт",
  "Терминал / склад",
  "Иное",
];
type Kind = keyof Catalog;
type Row = Supplier | Loading | Delivery | Crop;
type Fields = Omit<Supplier & Loading & Delivery & Crop, "id">;
function payload(row: Partial<Fields>, type: Kind, archived: boolean) {
  const {
    name,
    version,
    region,
    address,
    inn,
    contact,
    phone,
    email,
    supplierId,
    kind,
    country,
  } = row;
  const base = { name, version, type, archived };
  switch (type) {
    case "suppliers":
      return { ...base, region, inn, contact, phone, email };
    case "loading":
      return { ...base, region, address, supplierId: Number(supplierId) };
    case "delivery":
      return { ...base, country, kind };
    case "crops":
      return {
        ...base,
        metrics: row.metrics!.map((m) => ({
          id: m.id,
          name: m.name,
          unit: m.unit,
          mode: m.mode,
          norm: normalize(m.norm),
          tolerance: m.mode === "BAND" ? normalize(m.tolerance) : "0",
          min: m.min ? normalize(m.min) : null,
          max: m.max ? normalize(m.max) : null,
        })),
      };
  }
}
function Editor({
  type,
  row,
  close,
}: {
  type: Kind;
  row: Row | null;
  close: (id?: number) => void;
}) {
  const { catalog } = useApp();
  const [confirm, ask] = useState(false);
  const { register, control, handleSubmit, watch, reset } = useForm<Fields>({
    defaultValues: row || { metrics: [], country: "Россия" },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "metrics",
    keyName: "fieldKey",
  });
  const endpoint = row ? "catalog/" + type + "/" + row.id : "catalog";
  const submit = useSave(
    async ({
      data,
      action,
    }: {
      data: Partial<Fields>;
      action: "save" | "archive" | "delete";
    }) => {
      if (action === "delete")
        return api<{ id?: number; archived?: boolean }>(
          endpoint,
          { version: row!.version },
          "DELETE",
        );
      return api<{ id?: number; archived?: boolean }>(
        endpoint,
        payload(
          data,
          type,
          action === "archive" ? !row?.archived : !!row?.archived,
        ),
        row ? "PUT" : "POST",
      );
    },
    (result) => {
      ask(false);
      close(type === "crops" && !result.archived ? result.id : undefined);
    },
  );
  const archive = () => row && submit.mutate({ data: row, action: "archive" });
  const err = submit.error as Failure | null;
  const text = (key: keyof Fields, label: string, required = true) => (
    <label>
      {label}
      {required ? " *" : ""}
      <input
        type={key === "email" ? "email" : "text"}
        required={required}
        {...register(key)}
        aria-invalid={err?.field === key}
      />
      {err?.field === key && <small className="red">{err.message}</small>}
    </label>
  );
  const metricFields = (i: number) => {
    const field = (key: keyof Metric, required = false) => (
      <input
        aria-label={key + " " + (i + 1)}
        required={required}
        {...register(`metrics.${i}.${key}`)}
      />
    );
    return (
      <tr key={fields[i].fieldKey}>
        <td>{field("name", true)}</td>
        <td>{field("unit", true)}</td>
        <td>
          <select aria-label="Тип нормы" {...register(`metrics.${i}.mode`)}>
            <option value="MAX">не более</option>
            <option value="MIN">не менее</option>
            <option value="BAND">± допуск</option>
          </select>
        </td>
        <td>{field("norm", true)}</td>
        <td>
          {watch(`metrics.${i}.mode`) === "BAND"
            ? field("tolerance", true)
            : "—"}
        </td>
        <td>{field("min")}</td>
        <td>{field("max")}</td>
        <td>
          <button
            className="link"
            aria-label="Убрать показатель"
            type="button"
            onClick={() => remove(i)}
          >
            <Trash2 size={16} />
          </button>
        </td>
      </tr>
    );
  };
  return (
    <form
      className="panel editor stack"
      data-version={row?.version}
      aria-busy={submit.isPending}
      inert={submit.isPending}
      onSubmit={handleSubmit((data) => submit.mutate({ data, action: "save" }))}
    >
      <h2>{row ? row.name : titles[type]}</h2>
      {text("name", "Наименование")}
      {type === "suppliers" && (
        <>
          {text("region", "Регион")}
          {text("inn", "ИНН")}
          {text("contact", "Контактное лицо", false)}
          {text("phone", "Телефон", false)}
          {text("email", "Эл. почта", false)}
        </>
      )}
      {type === "loading" && (
        <>
          <label>
            Поставщик *
            <select required {...register("supplierId")}>
              <option value="">Выберите поставщика</option>
              <Options
                items={catalog.suppliers.filter(
                  (s) => !s.archived || s.id === (row as Loading)?.supplierId,
                )}
              />
            </select>
          </label>
          {text("region", "Регион, район")}
          {text("address", "Адрес")}
        </>
      )}
      {type === "delivery" && (
        <>
          <label>
            Тип точки *
            <select required {...register("kind")}>
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {text("country", "Страна")}
        </>
      )}
      {type === "crops" && (
        <>
          <p>Количество во всей системе учитывается в тоннах.</p>
          <b>Показатели качества культуры</b>
          <div className="table metrics">
            <table>
              <thead>
                <tr>
                  {[
                    "Показатель",
                    "Ед.",
                    "Тип нормы",
                    "Норма",
                    "Допуск ±",
                    "Мин.",
                    "Макс.",
                    "",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>{fields.map((_, i) => metricFields(i))}</tbody>
            </table>
          </div>
          <button
            type="button"
            className="link"
            onClick={() =>
              append({
                name: "",
                unit: "%",
                mode: "MAX",
                norm: "",
                tolerance: "0",
                min: "0",
                max: "100",
              })
            }
          >
            + Добавить показатель
          </button>
          <div className="notice">
            Фактические значения сравниваются с нормами культуры. Отклонения не
            меняют цену. Минимум и максимум ограничивают ввод.
          </div>
        </>
      )}
      {(!err?.field ||
        ![
          "name",
          "region",
          "inn",
          "contact",
          "phone",
          "email",
          "address",
          "country",
        ].includes(err.field)) && <ErrorBox error={err} />}
      <div className="actions end wrap">
        <button
          type="button"
          onClick={() => {
            reset();
            submit.reset();
            close();
          }}
        >
          {type === "crops" ? "Отменить изменения" : "Отмена"}
        </button>
        <button className="primary" disabled={submit.isPending}>
          Сохранить
        </button>
      </div>
      {row && (
        <div className="between">
          <button type="button" className="link" onClick={archive}>
            {row.archived ? "Восстановить" : "В архив"}
          </button>
          <button type="button" className="link red" onClick={() => ask(true)}>
            Удалить
          </button>
        </div>
      )}
      {confirm && (
        <Modal
          close={() => ask(false)}
          title={
            err?.code === "USED" ? "Нельзя удалить запись" : "Удалить запись?"
          }
        >
          <p>{row?.name}</p>
          {err && <div className="notice warn">{err.message}</div>}
          <div className="actions end">
            <button type="button" onClick={() => ask(false)}>
              Закрыть
            </button>
            {err?.code === "USED" ? (
              !row?.archived && (
                <button type="button" className="primary" onClick={archive}>
                  Перевести в архив
                </button>
              )
            ) : (
              <button
                type="button"
                className="red"
                onClick={() => submit.mutate({ data: {}, action: "delete" })}
              >
                Да, удалить
              </button>
            )}
          </div>
        </Modal>
      )}
    </form>
  );
}
export function Directories() {
  const type = useParams().type as Kind;
  const { catalog, stocks, search } = useApp();
  const [selected, select] = useState<number | null | undefined>(),
    [archive, toggle] = useState(false),
    [filter, set] = useState("");
  if (!Object.hasOwn(tabs, type)) return <Navigate to="/catalog/suppliers" />;
  const visible = (r: Row) =>
    (archive || !r.archived) && matches(search, ...Object.values(r));
  const supplier = (id: number) => catalog.suppliers.find((s) => s.id === id);
  const title = (r: Row) => (
    <button className="link item" onClick={() => select(r.id)}>
      {r.name} {r.archived && <span className="tag">Архив</span>}
    </button>
  );
  const edit = (r: Row) => (
    <button className="link" onClick={() => select(r.id)}>
      Изменить
    </button>
  );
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
  const table =
    type === "suppliers" ? (
      <Grid
        rows={catalog.suppliers.filter(
          (r) => visible(r) && (!filter || r.region === filter),
        )}
        cols={[
          ["Наименование", title, (r) => r.name],
          ["Регион", (r) => r.region, (r) => r.region],
          ["ИНН", (r) => r.inn, (r) => r.inn],
          [
            "Контакты",
            (r) => (
              <>
                {r.contact}
                <small>{r.phone || r.email}</small>
              </>
            ),
          ],
          [
            "Точек",
            (r) => catalog.loading.filter((l) => l.supplierId === r.id).length,
          ],
          [
            "Остаток, т",
            (r) => sum(stocks.filter((s) => s.loading.supplierId === r.id)),
          ],
        ]}
      />
    ) : type === "loading" ? (
      <Grid
        rows={catalog.loading.filter(
          (r) => visible(r) && (!filter || r.supplierId === Number(filter)),
        )}
        cols={[
          ["Наименование", title, (r) => r.name],
          [
            "Поставщик",
            (r) => supplier(r.supplierId)?.name,
            (r) => supplier(r.supplierId)?.name || "",
          ],
          ["Регион, район", (r) => r.region],
          ["Адрес", (r) => r.address],
          [
            "Остатки",
            (r) => <Link to={"/stocks?loading=" + r.id}>Открыть</Link>,
          ],
          [
            "Остаток, т",
            (r) => sum(stocks.filter((s) => s.loading.id === r.id)),
          ],
          ["Действия", edit],
        ]}
      />
    ) : (
      <Grid
        rows={catalog.delivery.filter(
          (r) => visible(r) && (!filter || r.kind === filter),
        )}
        cols={[
          ["Наименование", title, (r) => r.name],
          [
            "Тип",
            (r) => <span className="tag blue">{r.kind}</span>,
            (r) => r.kind,
          ],
          ["Страна", (r) => r.country, (r) => r.country],
          ["Действия", edit],
        ]}
      />
    );
  return (
    <>
      <Heading
        title="Справочники"
        hint="Записи справочников подставляются во все операции системы."
      />
      <div className="tabs">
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
                  ["", ...kinds].map((k) => (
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
              {table}
            </>
          )}
        </div>
        {row !== undefined && (
          <Editor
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
