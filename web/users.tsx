import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  api,
  ErrorBox,
  Grid,
  Heading,
  matches,
  roles,
  stamp,
  User,
  useApp,
  useList,
  useSave,
} from "./core";
type Form = {
  name: string;
  login: string;
  password: string;
  role: User["role"];
  enabled: boolean;
};
function save(row: User | null, values: Form) {
  return api(
    "users" + (row ? "/" + row.id : ""),
    {
      ...values,
      version: row?.version,
      password: values.password || undefined,
    },
    row ? "PUT" : "POST",
  );
}
function Editor({ row, close }: { row: User | null; close: () => void }) {
  const { register, handleSubmit } = useForm<Form>({
    defaultValues: {
      name: row?.name,
      login: row?.login,
      role: row?.role || "TRADER",
      enabled: row?.enabled ?? true,
    },
  });
  const submit = useSave((v: Form) => save(row, v), close);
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
export function Accounts() {
  const { me, search } = useApp();
  const users = useList<User[]>("users");
  const [edit, set] = useState<User | null | undefined>();
  const toggle = useSave(
    (r: User) =>
      save(r, {
        name: r.name,
        login: r.login,
        password: "",
        role: r.role,
        enabled: !r.enabled,
      }),
    () => set(undefined),
  );
  const open = (r: User | null) => {
    set(r);
    requestAnimationFrame(() =>
      document.querySelector("main form")?.scrollIntoView({ block: "center" }),
    );
  };
  return (
    <>
      <Heading
        title="Пользователи"
        hint="Учётные записи и роли. Права проверяются на сервере при каждом действии."
      >
        <button className="primary" onClick={() => open(null)}>
          Новый пользователь
        </button>
      </Heading>
      <ErrorBox error={users.error || toggle.error} />
      <Grid
        rows={(users.data || []).filter((r) =>
          matches(search, r.name, r.login, roles[r.role]),
        )}
        cols={[
          [
            "Пользователь",
            (r) => (
              <div className="row">
                <i>
                  {r.name
                    .split(" ")
                    .slice(0, 2)
                    .reverse()
                    .map((w) => w[0])}
                </i>
                <div>
                  {r.name}
                  {r.id === me.id && <small>Это вы</small>}
                </div>
              </div>
            ),
            (r) => r.name,
          ],
          ["Логин", (r) => r.login, (r) => r.login],
          [
            "Роль",
            (r) => <span className="tag blue">{roles[r.role]}</span>,
            (r) => r.role,
          ],
          [
            "Статус",
            (r) =>
              !r.enabled ? (
                <span className="tag">Отключена</span>
              ) : r.lockedUntil && Date.parse(r.lockedUntil) > Date.now() ? (
                <span className="tag warn">
                  Заблокирована до {stamp(r.lockedUntil)}
                </span>
              ) : (
                <span className="tag ok">Активна</span>
              ),
          ],
          [
            "Последний вход",
            (r) => (r.lastLogin ? stamp(r.lastLogin) : "—"),
            (r) => r.lastLogin || "",
          ],
          [
            "Действия",
            (r) => (
              <div className="actions">
                <button className="link" onClick={() => open(r)}>
                  Изменить
                </button>
                {me.id !== r.id && (
                  <button
                    className="link"
                    disabled={toggle.isPending}
                    onClick={() => toggle.mutate(r)}
                  >
                    {r.enabled ? "Отключить" : "Включить"}
                  </button>
                )}
              </div>
            ),
          ],
        ]}
      />
      <section className="panel">
        <h2>Права ролей</h2>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Раздел</th>
                <th>Руководство</th>
                <th>Трейдер</th>
                <th>Менеджер по продажам</th>
              </tr>
            </thead>
            <tbody>
              {[
                "Справочники",
                "Пополнение и актуализация остатков",
                "Остатки и история",
                "Пользователи",
              ].map((title, i) => (
                <tr key={title}>
                  <td>{title}</td>
                  <td>Ведение</td>
                  <td>{i === 3 ? "—" : i === 2 ? "Просмотр" : "Ведение"}</td>
                  <td>{i === 2 ? "Просмотр" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {edit !== undefined && (
        <Editor key={edit?.id || 0} row={edit} close={() => set(undefined)} />
      )}
    </>
  );
}
