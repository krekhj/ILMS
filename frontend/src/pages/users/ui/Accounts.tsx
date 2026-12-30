import { roles, User, useUser, useUsers } from "@/entities/user";
import { saveUser, UserEditor } from "@/features/edit-user";
import { useSave } from "@/shared/api";
import { matches, stamp, useSearch } from "@/shared/lib";
import { ErrorBox, Grid, Heading } from "@/shared/ui";
import { useState } from "react";
export function Accounts() {
  const me = useUser(),
    search = useSearch();
  const users = useUsers();
  const [edit, set] = useState<User | null | undefined>();
  const toggle = useSave(
    (r: User) =>
      saveUser(r, {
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
        <UserEditor
          key={edit?.id || 0}
          row={edit}
          close={() => set(undefined)}
        />
      )}
    </>
  );
}
