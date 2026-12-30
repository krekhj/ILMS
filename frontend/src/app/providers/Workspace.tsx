import { CatalogContext, useCatalogList } from "@/entities/catalog";
import { StocksContext, useStockList } from "@/entities/stock";
import { logout, User, UserContext } from "@/entities/user";
import { client } from "@/shared/api";
import { SearchContext } from "@/shared/lib";
import { ErrorBox } from "@/shared/ui";
import { Header } from "@/widgets/header";
import { Sidebar } from "@/widgets/sidebar";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AppRoutes } from "../router/Routes";
export function Workspace({ me }: { me: User }) {
  const write = me.role !== "SALES";
  const stocks = useStockList(),
    catalog = useCatalogList(write);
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
    <UserContext.Provider value={me}>
      <SearchContext.Provider value={search}>
        <StocksContext.Provider value={stocks.data}>
          <CatalogContext.Provider value={catalog.data ?? null}>
            <Sidebar count={count} />
            <div className="workspace">
              <Header search={search} find={find} />
              <main key={loc.pathname}>
                <AppRoutes me={me} />
              </main>
            </div>
          </CatalogContext.Provider>
        </StocksContext.Provider>
      </SearchContext.Provider>
    </UserContext.Provider>
  );
}
