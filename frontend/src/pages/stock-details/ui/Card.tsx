import { Quality } from "@/entities/catalog";
import { Photos, path, useStock } from "@/entities/stock";
import { useUser } from "@/entities/user";
import { Adjustment } from "@/features/adjust-stock";
import { day, fmt } from "@/shared/lib";
import { ErrorBox, Heading } from "@/shared/ui";
import { StockHistory } from "@/widgets/stock-history";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
export function Card() {
  const me = useUser();
  const { id } = useParams();
  const { data: s, error } = useStock(id);
  const [adjust, set] = useState(false);
  if (!s) return <ErrorBox error={error} />;
  const edit = me.role !== "SALES";
  return (
    <>
      <Heading
        title={"Остаток · " + s.crop.name}
        hint={s.loading.supplier.name + " · " + s.loading.name}
      >
        {edit && (
          <>
            <Link className="button" to={path(s) + "/edit"}>
              Исправить сведения об остатке
            </Link>
            {!s.crop.archived &&
              !s.loading.archived &&
              !s.loading.supplier.archived && (
                <Link className="button primary" to={path(s) + "/receive"}>
                  Пополнить остаток
                </Link>
              )}
          </>
        )}
      </Heading>
      <div className="columns summary">
        <section className="panel mint">
          <h2>Текущий остаток</h2>
          {Object.entries({
            "Общий остаток": fmt(s.total) + " т",
            "В резерве": fmt(s.reserved) + " т",
            Доступно: fmt(s.available) + " т",
            "Последнее подтверждение": day(s.confirmedAt),
          }).map(([k, v]) => (
            <div key={k} className="between">
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
          <div className="between cost">
            Закупочная цена<strong>{fmt(s.price, 2)} ₽/т</strong>
          </div>
          {edit && (
            <button className="link" onClick={() => set(true)}>
              Корректировать остаток
            </button>
          )}
        </section>
        <section className="panel">
          <div className="between">
            <h2>Фактические показатели качества</h2>
            {edit && (
              <Link className="button compact" to={path(s) + "/edit#quality"}>
                Изменить показатели
              </Link>
            )}
          </div>
          <Quality metrics={s.crop.metrics} facts={s.facts} />
          <p>Отклонения от нормативов не меняют цену.</p>
        </section>
      </div>
      <StockHistory stock={s} />
      <section className="panel">
        <h2>Фотографии</h2>
        <Photos photos={s.photos} />
        {!s.photos.length && <p>Фотографий пока нет.</p>}
        {edit && (
          <Link className="button" to={path(s) + "/edit#photos"}>
            Добавить фото
          </Link>
        )}
      </section>
      {adjust && <Adjustment row={s} close={() => set(false)} />}
    </>
  );
}
