import {
  deliveryKinds,
  Kind,
  Loading,
  Row,
  titles,
  useCatalog,
} from "@/entities/catalog";
import { api, Failure, useSave } from "@/shared/api";
import { ErrorBox, Modal, Options } from "@/shared/ui";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Fields, payload } from "../model/payload";
import { MetricsEditor } from "./MetricsEditor";
export function CatalogEditor({
  type,
  row,
  close,
}: {
  type: Kind;
  row: Row | null;
  close: (id?: number) => void;
}) {
  const catalog = useCatalog();
  const [confirm, ask] = useState(false);
  const form = useForm<Fields>({
    defaultValues: row || { metrics: [], country: "Россия" },
  });
  const { register, handleSubmit, reset } = form;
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
              {deliveryKinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {text("country", "Страна")}
        </>
      )}
      {type === "crops" && <MetricsEditor form={form} />}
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
