import { Quality } from "@/entities/catalog";
import { CardData } from "@/entities/stock";
import { day, fmt, stamp } from "@/shared/lib";
import { Grid, Modal } from "@/shared/ui";
import { useState } from "react";
const kinds: Record<string, string> = {
  create: "Начальный остаток",
  receive: "Пополнение",
  edit: "Исправление",
  adjust: "Корректировка",
  confirm: "Подтверждение",
};
export function StockHistory({ stock: s }: { stock: CardData }) {
  const [snapshot, show] = useState<number>();
  const record = s.movements.find((m) => m.id === snapshot);
  return (
    <>
      <section className="panel">
        <h2>История цены и журнал изменений</h2>
        <Grid
          rows={s.movements}
          cols={[
            [
              "Операция / автор",
              (r) => (
                <>
                  <button className="link" onClick={() => show(r.id)}>
                    {kinds[r.kind]} · {r.snapshot.author || r.actor.name}
                  </button>
                  {r.reason && <small>{r.reason}</small>}
                </>
              ),
            ],
            ["Дата цены", (r) => day(r.priceDate), (r) => r.priceDate],
            ["Внесено", (r) => stamp(r.at), (r) => r.at],
            [
              "Остаток, т",
              (r) =>
                r.before === r.after
                  ? fmt(r.after)
                  : fmt(r.before) + " → " + fmt(r.after),
            ],
            [
              "Резерв, т",
              (r) =>
                r.reservedBefore === r.reservedAfter
                  ? fmt(r.reservedAfter)
                  : fmt(r.reservedBefore) + " → " + fmt(r.reservedAfter),
            ],
            [
              "Цена, ₽/т",
              (r) =>
                r.oldPrice && r.oldPrice !== r.price
                  ? fmt(r.oldPrice, 2) + " → " + fmt(r.price, 2)
                  : fmt(r.price, 2),
            ],
          ]}
        />
      </section>
      {record && (
        <Modal
          title={kinds[record.kind] + " · " + stamp(record.at)}
          close={() => show(undefined)}
        >
          <p>
            {[
              record.snapshot.supplier,
              record.snapshot.loading,
              record.snapshot.crop,
            ].join(" · ")}
          </p>
          <p>{record.reason}</p>
          <Quality
            metrics={record.snapshot.metrics}
            facts={record.snapshot.facts}
          />
          <p>Добавлено фотографий · {record.snapshot.addedPhotos}</p>
        </Modal>
      )}
    </>
  );
}
