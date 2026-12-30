import styles from "./Header.module.css";
import { Search } from "lucide-react";
import { useLocation } from "react-router-dom";
export function Header({
  search,
  find,
}: {
  search: string;
  find: (value: string) => void;
}) {
  const loc = useLocation();
  return (
    <div className={styles.top}>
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
              window.location.assign("/stocks?q=" + encodeURIComponent(search));
          }}
        />
      </div>
    </div>
  );
}
