import { Kind, Row, useCatalog } from "@/entities/catalog";
import { sum, useStocks } from "@/entities/stock";
import { Grid } from "@/shared/ui";
import { Link } from "react-router-dom";
export function CatalogTable({
  type,
  filter,
  visible,
  select,
}: {
  type: Kind;
  filter: string;
  visible: (r: Row) => boolean;
  select: (id: number) => void;
}) {
  const catalog = useCatalog(),
    stocks = useStocks();
  const supplier = (id: number) => catalog.suppliers.find((s) => s.id === id);
  const title = (r: Row) => (
    <button className="link item" onClick={() => select(r.id)}>
      {r.name} {r.archived && <span className="tag">Архив</span>}
    </button>
  );
  const edit = (r: Row) => (
    <button className="link" onClick={() => select(r.id)}>
      Изменить
    </button>
  );
  const table =
    type === "suppliers" ? (
      <Grid
        rows={catalog.suppliers.filter(
          (r) => visible(r) && (!filter || r.region === filter),
        )}
        cols={[
          ["Наименование", title, (r) => r.name],
          ["Регион", (r) => r.region, (r) => r.region],
          ["ИНН", (r) => r.inn, (r) => r.inn],
          [
            "Контакты",
            (r) => (
              <>
                {r.contact}
                <small>{r.phone || r.email}</small>
              </>
            ),
          ],
          [
            "Точек",
            (r) => catalog.loading.filter((l) => l.supplierId === r.id).length,
          ],
          [
            "Остаток, т",
            (r) => sum(stocks.filter((s) => s.loading.supplierId === r.id)),
          ],
        ]}
      />
    ) : type === "loading" ? (
      <Grid
        rows={catalog.loading.filter(
          (r) => visible(r) && (!filter || r.supplierId === Number(filter)),
        )}
        cols={[
          ["Наименование", title, (r) => r.name],
          [
            "Поставщик",
            (r) => supplier(r.supplierId)?.name,
            (r) => supplier(r.supplierId)?.name || "",
          ],
          ["Регион, район", (r) => r.region],
          ["Адрес", (r) => r.address],
          [
            "Остатки",
            (r) => <Link to={"/stocks?loading=" + r.id}>Открыть</Link>,
          ],
          [
            "Остаток, т",
            (r) => sum(stocks.filter((s) => s.loading.id === r.id)),
          ],
          ["Действия", edit],
        ]}
      />
    ) : (
      <Grid
        rows={catalog.delivery.filter(
          (r) => visible(r) && (!filter || r.kind === filter),
        )}
        cols={[
          ["Наименование", title, (r) => r.name],
          [
            "Тип",
            (r) => <span className="tag blue">{r.kind}</span>,
            (r) => r.kind,
          ],
          ["Страна", (r) => r.country, (r) => r.country],
          ["Действия", edit],
        ]}
      />
    );
  return table;
}
