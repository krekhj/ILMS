import { logout, roles, useUser } from "@/entities/user";
import { BookText, LogOut, Package, RefreshCw, UsersRound } from "lucide-react";
import { NavLink } from "react-router-dom";
export function Sidebar({ count }: { count?: number }) {
  const me = useUser();
  const write = me.role !== "SALES";
  return (
    <aside>
      <div className="brand">
        <img src="/wheat.png" />
        <div>
          УОЛП<small>Учёт и логистика</small>
        </div>
      </div>
      <nav>
        <p>Учёт товара</p>
        <NavLink to="/stocks">
          <Package />
          Остатки
        </NavLink>
        {write && (
          <>
            <NavLink to="/refresh">
              <RefreshCw />
              Актуализация{!!count && <em>{count}</em>}
            </NavLink>
            <p>Данные</p>
            <NavLink to="/catalog">
              <BookText />
              Справочники
            </NavLink>
          </>
        )}
        {me.role === "ADMIN" && (
          <>
            <p>Администрирование</p>
            <NavLink to="/users">
              <UsersRound />
              Пользователи
            </NavLink>
          </>
        )}
      </nav>
      <div className="profile">
        <i>
          {me.name
            .split(" ")
            .slice(0, 2)
            .reverse()
            .map((w) => w[0])
            .join("")}
        </i>
        <div>
          <b>
            {me.name
              .split(" ")
              .map((s, i) => (i ? s[0] + "." : s))
              .join(" ")}
          </b>
          <small>{roles[me.role]}</small>
        </div>
        <button title="Выйти" onClick={logout}>
          <LogOut />
        </button>
      </div>
    </aside>
  );
}
