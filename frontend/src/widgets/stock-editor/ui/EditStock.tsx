import { Quality } from "@/entities/catalog";
import { Stock } from "@/entities/stock";
import { PriceWarning } from "@/features/confirm-price";
import { UploadPhoto } from "@/features/upload-photo";
import { Failure } from "@/shared/api";
import { fmt, normalize, nowDay } from "@/shared/lib";
import { ErrorBox, Heading, Options } from "@/shared/ui";
import { Link } from "react-router-dom";
import { useStockForm } from "../model/useStockForm";
export function EditStock(props: { old?: Stock; mode?: string }) {
  const {
    old,
    edit,
    receive,
    files,
    attach,
    facts,
    change,
    snooze,
    later,
    register,
    handleSubmit,
    setValue,
    values,
    crop,
    warning,
    warn,
    save,
    submit,
    back,
    catalog,
  } = useStockForm(props);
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
      <UploadPhoto
        files={files}
        attach={attach}
        existing={edit ? old!.photos : undefined}
      />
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
        <PriceWarning
          warning={warning}
          close={() => warn(null)}
          confirm={(token) => submit(values, token)}
        />
      )}
    </form>
  );
}
