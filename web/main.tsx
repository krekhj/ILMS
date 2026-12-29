import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  BookText,
  ChartLine,
  Check,
  Clock3,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  LogOut,
  Package,
  RefreshCw,
  Search,
  UserRound,
  UsersRound,
  Warehouse,
} from "lucide-react";
import {
  activity,
  api,
  client,
  Context,
  ErrorBox,
  Failure,
  roles,
  useList,
  User,
  Catalog,
  Stock,
} from "./core";
import { Directories } from "./catalog";
import { Accounts } from "./users";
import { Stocks, Card, StockForm, Refresh } from "./stock";
import "@fontsource-variable/inter";
import "./style.css";

function Login({ expired }: { expired: boolean }) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<{ login: string; password: string }>();
  const [visible, show] = useState(false),
    [error, set] = useState<Failure | null>(null);
  const [time, tick] = useState(Date.now());
  useEffect(() => {
    if (!error?.until) return;
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [error]);
  const seconds = error?.until
    ? Math.max(0, Math.ceil((Date.parse(error.until) - time) / 1000))
    : 0;
  return (
    <main className="login">
      <section className="hero">
        <div className="art" />
        <div className="pitch">
          <h1>
            Остатки, ставки и продажи
            <br />
            сельхозпродукции
            <br />в одном окне
          </h1>
          <p>Учёт товара по поставщикам, культурам и точкам погрузки.</p>
          {[
            [
              <Warehouse />,
              "Остатки по каждой точке",
              "Общий объём, резерв и доступный остаток",
            ],
            [
              <Check />,
              "Контроль качества",
              "Фактические показатели и отклонения от норм",
            ],
            [
              <ChartLine />,
              "История закупочных цен",
              "Дата цены, время изменения и автор",
            ],
          ].map(([icon, title, sub], i) => (
            <div className="benefit" key={i}>
              <i>{icon}</i>
              <div>
                <b>{title}</b>
                <small>{sub}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="signin">
        <form
          onSubmit={handleSubmit(async (data) => {
            try {
              const me = await api<User>("auth/login", data);
              client.setQueryData(["auth/me"], me);
            } catch (e) {
              set(e as Failure);
              tick(Date.now());
            }
          })}
        >
          <div className="brand">
            <img src="/green.png" />
            <div>
              УОЛП<small>Учёт остатков, логистики и продаж</small>
            </div>
          </div>
          <h1>Вход в систему</h1>
          <p>Введите логин и пароль, выданные руководством.</p>
          <label>
            Логин
            <div className="withicon">
              <UserRound />
              <input
                required
                autoComplete="username"
                placeholder="Например, d.petrov…"
                {...register("login")}
              />
            </div>
          </label>
          <label>
            Пароль
            <div className="withicon">
              <LockKeyhole />
              <input
                required
                type={visible ? "text" : "password"}
                placeholder="Введите пароль…"
                autoComplete="current-password"
                {...register("password")}
              />
              <button
                type="button"
                aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {seconds > 0 ? (
            <div className="notice warn">
              {error?.message}. Повторите через {Math.floor(seconds / 60)}:
              {String(seconds % 60).padStart(2, "0")}
            </div>
          ) : error?.until ? null : error ? (
            <ErrorBox error={error} />
          ) : expired ? (
            <div className="notice">Сеанс завершён. Войдите снова.</div>
          ) : null}
          <button className="primary" disabled={isSubmitting || seconds > 0}>
            Войти <ArrowRight />
          </button>
          <div className="help">
            <Info />
            Чтобы получить доступ или восстановить пароль, обратитесь к
            руководству.
          </div>
          <small>
            <Clock3 /> Сеанс завершится через 8 часов бездействия.
          </small>
        </form>
        <span>УОЛП · Версия 1.0 · MVP</span>
      </section>
    </main>
  );
}
function Workspace({ me }: { me: User }) {
  const write = me.role !== "SALES";
  const stocks = useList<Stock[]>("stocks"),
    catalog = useList<Catalog>("catalog", write);
  const [search, find] = useState(""),
    loc = useLocation();
  useEffect(() => {
    find(new URLSearchParams(loc.search).get("q") || "");
    window.scrollTo(0, 0);
    if (["/stocks", "/refresh"].includes(loc.pathname))
      void client.invalidateQueries({ queryKey: ["stocks"] });
    if (loc.pathname.startsWith("/catalog/") && write)
      void client.invalidateQueries({ queryKey: ["catalog"] });
  }, [loc.pathname]);
  const count = stocks.data?.filter((s) => s.stale).length;
  const logout = async () => {
    await api("auth/logout", {});
    client.clear();
    window.location.assign("/");
  };
  if (stocks.error || catalog.error)
    return (
      <section className="panel">
        <ErrorBox error={stocks.error || catalog.error} />
        <button onClick={() => location.reload()}>Повторить</button>
        <button onClick={logout}>Выйти</button>
      </section>
    );
  if (!stocks.data || (write && !catalog.data))
    return <div className="empty">Загрузка…</div>;
  return (
    <Context.Provider
      value={{
        me,
        stocks: stocks.data,
        catalog: catalog.data!,
        search,
        clear: () => find(""),
      }}
    >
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
      <div className="workspace">
        <div className="top">
          <div className="withicon">
            <Search />
            <input
              aria-label="Поиск"
              type="search"
              value={search}
              onChange={(e) => find(e.target.value)}
              placeholder="Поиск по культуре, поставщику или точке"
              onKeyDown={(e) => {
                if (e.key === "Enter" && loc.pathname.startsWith("/stocks/"))
                  window.location.assign(
                    "/stocks?q=" + encodeURIComponent(search),
                  );
              }}
            />
          </div>
        </div>
        <main key={loc.pathname}>
          <Routes>
            <Route path="/stocks" element={<Stocks />} />
            <Route path="/stocks/:id" element={<Card />} />
            {write && (
              <>
                <Route path="/stocks/new" element={<StockForm />} />
                <Route path="/stocks/:id/:mode" element={<StockForm />} />
                <Route path="/refresh" element={<Refresh />} />
                <Route
                  path="/catalog"
                  element={<Navigate to="/catalog/suppliers" replace />}
                />
                <Route path="/catalog/:type" element={<Directories />} />
              </>
            )}
            {me.role === "ADMIN" && (
              <Route path="/users" element={<Accounts />} />
            )}
            <Route path="*" element={<Navigate to="/stocks" replace />} />
          </Routes>
        </main>
      </div>
    </Context.Provider>
  );
}
function App() {
  const [expired, set] = useState(false);
  const me = useQuery({
    queryKey: ["auth/me"],
    queryFn: () =>
      api<User>("auth/me").catch((e: Failure) => {
        if (e.message.includes("Войдите") || e.message.includes("Сеанс"))
          return null;
        throw e;
      }),
    staleTime: Infinity,
  });
  useEffect(() => {
    function expire() {
      set(true);
      client.setQueryData(["auth/me"], null);
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth/me" });
    }
    window.addEventListener("expired", expire);
    const timer = setInterval(() => {
      if (me.data && Date.now() - activity() >= 28800000) expire();
    }, 5000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("expired", expire);
    };
  }, [me.data]);
  if (me.error) return <ErrorBox error={me.error} />;
  if (me.isPending) return null;
  return me.data ? <Workspace me={me.data} /> : <Login expired={expired} />;
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
