import { decimalValue, normalize } from "@/shared/lib";
import { Metric } from "../model/types";
export function Quality({
  metrics,
  facts,
  update,
}: {
  metrics: Metric[];
  facts: Record<string, string>;
  update?: (key: string, v: string) => void;
}) {
  function deviation(m: Metric, value: string) {
    if (!value) return "—";
    try {
      const n = decimalValue(normalize(value));
      const diff = n.minus(m.norm);
      const outside =
        m.mode === "MAX"
          ? diff.gt(0)
          : m.mode === "MIN"
            ? diff.lt(0)
            : diff.abs().gt(m.tolerance);
      if (!outside) return "В норме";
      return (
        <span className="tag warn">
          {diff.gt(0) ? "+" : ""}
          {diff.toFixed().replace(".", ",")} {m.unit === "%" ? "п. п." : m.unit}
        </span>
      );
    } catch {
      return "Проверьте ввод";
    }
  }
  if (!metrics.length) return <p>Показатели для культуры не заданы.</p>;
  return (
    <div className="table quality">
      <table>
        <thead>
          <tr>
            <th>Показатель</th>
            <th>Фактическое значение</th>
            <th>Норматив</th>
            <th>Отклонение</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map((m) => {
            const key = String(m.id),
              v = facts[key] ?? "";
            return (
              <tr key={key}>
                <td>{m.name}</td>
                <td>
                  {update ? (
                    <input
                      aria-label={m.name}
                      placeholder={m.unit}
                      inputMode="decimal"
                      value={v}
                      onChange={(e) => update(key, e.target.value)}
                    />
                  ) : v ? (
                    v.replace(".", ",") + " " + m.unit
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  {m.mode === "MAX" ? "≤ " : m.mode === "MIN" ? "≥ " : ""}
                  {m.norm.replace(".", ",")}
                  {m.mode === "BAND" ? " ± " + m.tolerance : ""} {m.unit}
                </td>
                <td>{deviation(m, v)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
