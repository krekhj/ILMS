import { Stock, caption } from "@/entities/stock";
import { api, StockCommand, useSave } from "@/shared/api";
import { decimalValue, fmt, normalize } from "@/shared/lib";
import { ErrorBox, Modal } from "@/shared/ui";
import { useState } from "react";
import { useForm } from "react-hook-form";
export function Adjustment({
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
      } satisfies StockCommand),
    close,
  );
  const total = normalize(watch("total"));
  let diff = "—";
  try {
    diff = fmt(decimalValue(total).minus(row.total));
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
