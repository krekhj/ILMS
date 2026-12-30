import { roles, User } from "@/entities/user";
import { useSave } from "@/shared/api";
import { ErrorBox } from "@/shared/ui";
import { useForm } from "react-hook-form";
import { Form, saveUser } from "../api/save";
export function UserEditor({
  row,
  close,
}: {
  row: User | null;
  close: () => void;
}) {
  const { register, handleSubmit } = useForm<Form>({
    defaultValues: {
      name: row?.name,
      login: row?.login,
      role: row?.role || "TRADER",
      enabled: row?.enabled ?? true,
    },
  });
  const submit = useSave((v: Form) => saveUser(row, v), close);
  return (
    <form className="panel" onSubmit={handleSubmit((v) => submit.mutate(v))}>
      <h2>{row ? "Изменить пользователя" : "Новый пользователь"}</h2>
      <div className="columns">
        <div className="stack">
          <label>
            ФИО *<input autoFocus required {...register("name")} />
          </label>
          <label>
            Логин *<input required autoComplete="off" {...register("login")} />
          </label>
          <label>
            {row ? "Новый пароль" : "Пароль *"}
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required={!row}
              {...register("password")}
            />
            <small>Не менее 8 символов</small>
          </label>
        </div>
        <div className="stack">
          Роль *
          {Object.entries(roles).map(([v, label], i) => (
            <label className="radio" key={v}>
              <input type="radio" value={v} {...register("role")} />
              <div>
                {label}
                <small>
                  {
                    [
                      "Все разделы и управление пользователями",
                      "Справочники, пополнение и актуализация",
                      "Просмотр остатков и истории",
                    ][i]
                  }
                </small>
              </div>
            </label>
          ))}
        </div>
      </div>
      <ErrorBox error={submit.error} />
      <div className="actions end">
        <button type="button" onClick={close}>
          Отмена
        </button>
        <button className="primary" disabled={submit.isPending}>
          {row ? "Сохранить" : "Создать пользователя"}
        </button>
      </div>
    </form>
  );
}
