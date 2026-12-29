import { useState } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { CalendarDays, Check, Clock3, Plus } from "lucide-react";
import Decimal from "decimal.js";
import {
  api,
  day,
  ErrorBox,
  Failure,
  fmt,
  Grid,
  Heading,
  matches,
  Metric,
  Modal,
  normalize,
  nowDay,
  Options,
  stamp,
  Stock,
  CardData,
  sum,
  useApp,
  useList,
  useSave,
} from "./core";

const path = (s: Stock) => "/stocks/" + s.id;
const days = (s: Stock) =>
  Math.floor((Date.now() - Date.parse(s.confirmedAt)) / 86400000);
const caption = (s: Stock) =>
  [s.loading.supplier.name, s.loading.name, s.crop.name].join(" · ");
const number = (s: string) => new Decimal(s || 0);
function Quality({
  metrics,
  facts,
  update,
}: {
  metrics: Metric[];
  facts: Record<string, string>;
  update?: (key: string, v: string) => void;
}) {
  function deviation(m: Metric, value: string) {
    if (!value) return "—";
    try {
      const n = number(normalize(value));
      const diff = n.minus(m.norm);
      const outside =
        m.mode === "MAX"
          ? diff.gt(0)
          : m.mode === "MIN"
            ? diff.lt(0)
            : diff.abs().gt(m.tolerance);
      if (!outside) return "В норме";
      return (
        <span className="tag warn">
          {diff.gt(0) ? "+" : ""}
          {diff.toFixed().replace(".", ",")} {m.unit === "%" ? "п. п." : m.unit}
        </span>
      );
    } catch {
      return "Проверьте ввод";
    }
  }
  if (!metrics.length) return <p>Показатели для культуры не заданы.</p>;
  return (
    <div className="table quality">
      <table>
        <thead>
          <tr>
            <th>Показатель</th>
            <th>Фактическое значение</th>
            <th>Норматив</th>
            <th>Отклонение</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => {
            const key = String(m.id),
              v = facts[key] ?? "";
            return (
              <tr key={key}>
                <td>{m.name}</td>
                <td>
                  {update ? (
                    <input
                      aria-label={m.name}
                      placeholder={m.unit}
                      inputMode="decimal"
                      value={v}
                      onChange={(e) => update(key, e.target.value)}
                    />
                  ) : v ? (
                    v.replace(".", ",") + " " + m.unit
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  {m.mode === "MAX" ? "≤ " : m.mode === "MIN" ? "≥ " : ""}
                  {m.norm.replace(".", ",")}
                  {m.mode === "BAND" ? " ± " + m.tolerance : ""} {m.unit}
                </td>
                <td>{deviation(m, v)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
function Photos({ photos }: { photos: Stock["photos"] }) {
  return (
    <div className="photos">
      {photos.map((p) => (
        <a
          target="_blank"
          rel="noreferrer"
          key={p.id}
          href={"/api/stocks/photos/" + p.id}
        >
          <img alt="Открыть фотографию" src={"/api/stocks/photos/" + p.id} />
        </a>
      ))}
    </div>
  );
}
function Stale({ row }: { row: Stock }) {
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
export function Stocks() {
  const { stocks, me, search } = useApp();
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
      (!positive || number(r.total).gt(0)) &&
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
      <div className="actions filters stock-filters">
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
        <Grid
          rows={rows}
          footer={
            <>
              <span>
                Показано {rows.length} из {stocks.length}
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
                <Link
                  to={r.stale && write ? "/refresh?stock=" + r.id : path(r)}
                >
                  {r.stale && write ? "Актуализировать" : "Открыть остаток"} ›
                </Link>
              ),
            ],
          ]}
        />
      )}
    </>
  );
}
const kinds: Record<string, string> = {
  create: "Начальный остаток",
  receive: "Пополнение",
  edit: "Исправление",
  adjust: "Корректировка",
  confirm: "Подтверждение",
};
export function Card() {
  const { me } = useApp();
  const { id } = useParams();
  const { data: s, error } = useList<CardData>("stocks/" + id);
  const [adjust, set] = useState(false),
    [snapshot, show] = useState<number>();
  if (!s) return <ErrorBox error={error} />;
  const edit = me.role !== "SALES";
  const record = s.movements.find((m) => m.id === snapshot);
  return (
    <>
      <Heading
        title={"Остаток · " + s.crop.name}
        hint={s.loading.supplier.name + " · " + s.loading.name}
      >
        {edit && (
          <>
            <Link className="button" to={path(s) + "/edit"}>
              Исправить сведения об остатке
            </Link>
            {!s.crop.archived &&
              !s.loading.archived &&
              !s.loading.supplier.archived && (
                <Link className="button primary" to={path(s) + "/receive"}>
                  Пополнить остаток
                </Link>
              )}
          </>
        )}
      </Heading>
      <div className="columns summary">
        <section className="panel mint">
          <h2>Текущий остаток</h2>
          {Object.entries({
            "Общий остаток": fmt(s.total) + " т",
            "В резерве": fmt(s.reserved) + " т",
            Доступно: fmt(s.available) + " т",
            "Последнее подтверждение": day(s.confirmedAt),
          }).map(([k, v]) => (
            <div key={k} className="between">
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
          <div className="between cost">
            Закупочная цена<strong>{fmt(s.price, 2)} ₽/т</strong>
          </div>
          {edit && (
            <button className="link" onClick={() => set(true)}>
              Корректировать остаток
            </button>
          )}
        </section>
        <section className="panel">
          <div className="between">
            <h2>Фактические показатели качества</h2>
            {edit && (
              <Link className="button compact" to={path(s) + "/edit#quality"}>
                Изменить показатели
              </Link>
            )}
          </div>
          <Quality metrics={s.crop.metrics} facts={s.facts} />
          <p>Отклонения от нормативов не меняют цену.</p>
        </section>
      </div>
      <section className="panel">
        <h2>История цены и журнал изменений</h2>
        <Grid
          rows={s.movements}
          cols={[
            [
              "Операция / автор",
              (r) => (
                <>
                  <button className="link" onClick={() => show(r.id)}>
                    {kinds[r.kind]} · {r.snapshot.author || r.actor.name}
                  </button>
                  {r.reason && <small>{r.reason}</small>}
                </>
              ),
            ],
            ["Дата цены", (r) => day(r.priceDate), (r) => r.priceDate],
            ["Внесено", (r) => stamp(r.at), (r) => r.at],
            [
              "Остаток, т",
              (r) =>
                r.before === r.after
                  ? fmt(r.after)
                  : fmt(r.before) + " → " + fmt(r.after),
            ],
            [
              "Резерв, т",
              (r) =>
                r.reservedBefore === r.reservedAfter
                  ? fmt(r.reservedAfter)
                  : fmt(r.reservedBefore) + " → " + fmt(r.reservedAfter),
            ],
            [
              "Цена, ₽/т",
              (r) =>
                r.oldPrice && r.oldPrice !== r.price
                  ? fmt(r.oldPrice, 2) + " → " + fmt(r.price, 2)
                  : fmt(r.price, 2),
            ],
          ]}
        />
      </section>
      <section className="panel">
        <h2>Фотографии</h2>
        <Photos photos={s.photos} />
        {!s.photos.length && <p>Фотографий пока нет.</p>}
        {edit && (
          <Link className="button" to={path(s) + "/edit#photos"}>
            Добавить фото
          </Link>
        )}
      </section>
      {adjust && <Adjustment row={s} close={() => set(false)} />}
      {record && (
        <Modal
          title={kinds[record.kind] + " · " + stamp(record.at)}
          close={() => show(undefined)}
        >
          <p>
            {[
              record.snapshot.supplier,
              record.snapshot.loading,
              record.snapshot.crop,
            ].join(" · ")}
          </p>
          <p>{record.reason}</p>
          <Quality
            metrics={record.snapshot.metrics}
            facts={record.snapshot.facts}
          />
          <p>Добавлено фотографий · {record.snapshot.addedPhotos}</p>
        </Modal>
      )}
    </>
  );
}
type FormFields = {
  supplierId: string;
  loadingId: string;
  cropId: string;
  price: string;
  priceDate: string;
  total: string;
};
export function StockForm() {
  const { id, mode } = useParams();
  const { data, error } = useList<Stock>("stocks/" + id, !!id);
  if (id && !data) return <ErrorBox error={error} />;
  if (id && mode !== "receive" && mode !== "edit")
    return <Navigate to="/stocks" />;
  return <EditStock old={data} mode={mode} />;
}
function EditStock({ old: initial, mode }: { old?: Stock; mode?: string }) {
  const [old] = useState(initial);
  const app = useApp();
  const [catalog] = useState(app.catalog);
  const navigate = useNavigate();
  const edit = mode === "edit",
    receive = mode === "receive";
  const [files, attach] = useState<File[]>([]),
    [facts, change] = useState<Record<string, string>>(edit ? old!.facts : {}),
    [snooze, later] = useState(false);
  const { register, handleSubmit, watch, setValue } = useForm<FormFields>({
    defaultValues: {
      cropId: old?.crop.id.toString() || "",
      supplierId: old?.loading.supplierId.toString() || "",
      loadingId: old?.loading.id.toString() || "",
      total: edit ? old?.total : "",
      price: old?.price || "",
      priceDate: edit ? old!.priceDate.slice(0, 10) : nowDay(),
    },
  });
  const values = watch();
  const crop = old?.crop || catalog.crops.find((c) => c.id === +values.cropId);
  const [warning, warn] = useState<Failure | null>(null);
  const save = useSave(
    async ({ form, token }: { form: FormFields; token?: string }) => {
      const price = normalize(form.price);
      const data = {
        ...(old
          ? { action: mode, version: old.version }
          : {
              loadingId: +form.loadingId,
              supplierId: +form.supplierId,
              cropId: +form.cropId,
            }),
        total: edit ? undefined : normalize(form.total),
        price: price || undefined,
        priceDate: form.priceDate,
        confirmPrice: token,
        cropVersion: crop?.version,
        facts: snooze
          ? {}
          : Object.fromEntries(
              (crop?.metrics || []).map((m) => [
                m.id,
                normalize(facts[String(m.id)] || ""),
              ]),
            ),
      };
      const payload = new FormData();
      payload.append("payload", JSON.stringify(data));
      files.forEach((f) => payload.append("photos", f));
      try {
        return await api<{ id: number }>(
          old ? "stocks/" + old.id : "stocks",
          payload,
        );
      } catch (e) {
        if ((e as Failure).code === "PRICE") warn(e as Failure);
        throw e;
      }
    },
    () => {},
  );
  function submit(form: FormFields, token?: string) {
    save.mutate(
      { form, token },
      { onSuccess: (r) => navigate("/stocks/" + (r as { id: number }).id) },
    );
  }
  const back = old ? path(old) : "/stocks";
  return (
    <form
      onChange={() => {
        if (save.isError) save.reset();
      }}
      onSubmit={handleSubmit((form) => submit(form))}
    >
      <Heading
        title={
          edit
            ? "Исправить сведения об остатке"
            : receive
              ? "Пополнение остатка"
              : "Добавить позицию остатка"
        }
        hint={
          edit
            ? "Изменения сохранятся в журнале."
            : receive
              ? "Новый объём заменит весь текущий остаток на точке."
              : "Выберите культуру, поставщика и точку погрузки. Укажите начальный остаток и цену."
        }
      />
      <section className="panel">
        <h2>Позиция остатка</h2>
        <div className="three">
          <label>
            Культура *
            <select
              required
              disabled={!!old}
              {...register("cropId", { onChange: () => change({}) })}
            >
              <option value="">Выберите культуру</option>
              <Options
                items={
                  old ? [old.crop] : catalog.crops.filter((c) => !c.archived)
                }
              />
            </select>
          </label>
          <label>
            Поставщик *
            <select
              required
              disabled={!!old}
              {...register("supplierId", {
                onChange: () => setValue("loadingId", ""),
              })}
            >
              <option value="">Выберите поставщика</option>
              <Options
                items={
                  old
                    ? [old.loading.supplier]
                    : catalog.suppliers.filter((s) => !s.archived)
                }
              />
            </select>
          </label>
          <label>
            Точка погрузки *
            <select required disabled={!!old} {...register("loadingId")}>
              <option value="">Выберите точку</option>
              <Options
                items={
                  old
                    ? [old.loading]
                    : catalog.loading.filter(
                        (l) =>
                          !l.archived && l.supplierId === +values.supplierId,
                      )
                }
              />
            </select>
          </label>
        </div>
      </section>
      <section className="panel">
        <h2>{edit ? "Сведения об остатке" : "Данные поступления"}</h2>
        <div className="three">
          <label>
            {edit
              ? "Текущий остаток, т"
              : receive
                ? "Новый объём, т *"
                : "Начальный остаток, т *"}
            <input
              readOnly={edit}
              required
              inputMode="decimal"
              {...register("total")}
            />
          </label>
          <label>
            Закупочная цена, ₽/т {receive ? "" : "*"}
            <input
              required={!receive}
              inputMode="decimal"
              {...register("price")}
            />
          </label>
          <label>
            Дата цены *
            <input
              type="date"
              required
              max={nowDay()}
              {...register("priceDate")}
            />
          </label>
        </div>
        <div className="notice">
          {old && (
            <b>
              Сейчас {fmt(old.total)} т по {fmt(old.price, 2)} ₽/т.{" "}
            </b>
          )}
          {!edit && values.total && (
            <b>
              Новый остаток — {fmt(normalize(values.total))} т по{" "}
              {fmt(normalize(values.price) || old?.price || "0", 2)} ₽/т.
            </b>
          )}
          <small>
            {old
              ? edit
                ? "Количество можно уменьшить через корректировку."
                : "Количество заменяется полностью. Если цена та же, дата цены сохранится. Качество и фотографии укажите заново."
              : "Для существующей позиции откройте её карточку и выберите «Пополнить остаток»."}
          </small>
        </div>
      </section>
      <section className="panel" id="quality">
        <div className="between">
          <h2>Фактические показатели качества</h2>
          {!edit && (
            <button type="button" onClick={() => later(!snooze)}>
              {snooze ? "Внести сейчас" : "Внести позже"}
            </button>
          )}
        </div>
        {!snooze && crop && (
          <Quality
            metrics={crop.metrics}
            facts={facts}
            update={(key, v) => change({ ...facts, [key]: v })}
          />
        )}
        <p>
          Фактические значения можно внести позже, после получения результатов
          лаборатории.
        </p>
      </section>
      <section className="panel" id="photos">
        <h2>Фотографии</h2>
        {edit && <Photos photos={old!.photos} />}
        <div className="actions">
          <label className="button">
            Добавить фото
            <input
              hidden
              type="file"
              multiple
              accept="image/png,image/jpeg"
              onChange={(e) => {
                attach([...files, ...Array.from(e.target.files || [])]);
                e.target.value = "";
              }}
            />
          </label>
          <p>JPEG или PNG, до 10 МБ на файл</p>
        </div>
        {files.map((f, i) => (
          <button
            type="button"
            className="link"
            key={i}
            onClick={() => attach(files.filter((_, idx) => idx !== i))}
          >
            {f.name} ×
          </button>
        ))}
      </section>
      {(save.error as Failure)?.code !== "PRICE" && (
        <ErrorBox error={save.error} />
      )}
      <div className="actions end">
        <Link className="button" to={back}>
          Отмена
        </Link>
        <button className="primary" disabled={save.isPending}>
          {edit
            ? "Сохранить"
            : receive
              ? "Пополнить остаток"
              : "Добавить позицию"}
        </button>
      </div>
      {warning && (
        <Modal title="Проверьте закупочную цену" close={() => warn(null)}>
          <div className="notice warn">{warning.message}</div>
          <div className="actions end">
            <button type="button" onClick={() => warn(null)}>
              Исправить
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                warn(null);
                submit(values, warning.token);
              }}
            >
              Подтвердить цену
            </button>
          </div>
        </Modal>
      )}
    </form>
  );
}
function Adjustment({
  row: initial,
  close,
}: {
  row: Stock;
  close: () => void;
}) {
  const [row] = useState(initial);
  const { register, watch, handleSubmit } = useForm<{
    total: string;
    reason: string;
    comment: string;
  }>({ defaultValues: { total: row.total } });
  const save = useSave(
    (v: { total: string; reason: string; comment: string }) =>
      api("stocks/" + row.id, {
        action: "adjust",
        version: row.version,
        total: normalize(v.total),
        reason: [v.reason, v.comment.trim()].filter(Boolean).join(" · "),
      }),
    close,
  );
  const total = normalize(watch("total"));
  let diff = "—";
  try {
    diff = fmt(number(total).minus(row.total));
  } catch {
    diff = "—";
  }
  return (
    <Modal title="Корректировка остатка" close={close}>
      <form className="stack" onSubmit={handleSubmit((v) => save.mutate(v))}>
        <p>{caption(row)}</p>
        <div className="three">
          {["Сейчас в системе", "Новое количество", "Изменение"].map((t, i) => (
            <div className="stat" key={t}>
              {t}
              <strong>{[fmt(row.total), fmt(total), diff][i]} т</strong>
            </div>
          ))}
        </div>
        <label>
          Фактический остаток у поставщика, т *
          <input
            autoFocus
            required
            inputMode="decimal"
            {...register("total")}
          />
          <small>
            Можно только уменьшить. Для увеличения оформите пополнение.
          </small>
        </label>
        <label>
          Причина корректировки *
          <input
            required
            list="reasons"
            maxLength={400}
            {...register("reason")}
          />
          <datalist id="reasons">
            <option>Продано поставщиком третьему лицу</option>
            <option>Уточнение по результатам сверки</option>
          </datalist>
        </label>
        <label>
          Комментарий
          <textarea maxLength={500} {...register("comment")} />
        </label>
        <p>
          Закупочная цена не изменится. В журнале сохранятся ваше имя и прежнее
          количество.
        </p>
        <ErrorBox error={save.error} />
        <div className="actions end">
          <button type="button" onClick={close}>
            Отмена
          </button>
          <button className="primary" disabled={save.isPending}>
            Сохранить корректировку
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Refresh() {
  const { stocks, search } = useApp();
  const [params] = useSearchParams();
  const [current, select] = useState<Stock>();
  const rows = stocks
    .filter(
      (r) => r.stale && matches(search, caption(r), r.loading.supplier.phone),
    )
    .sort((a, b) => a.confirmedAt.localeCompare(b.confirmedAt));
  const confirm = useSave(
    (s: Stock) =>
      api("stocks/" + s.id, { action: "confirm", version: s.version }),
    () => {},
  );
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
