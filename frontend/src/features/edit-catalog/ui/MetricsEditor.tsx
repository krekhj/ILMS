import styles from "./MetricsEditor.module.css";
import { Metric } from "@/entities/catalog";
import { Trash2 } from "lucide-react";
import { UseFormReturn, useFieldArray } from "react-hook-form";
import { Fields } from "../model/payload";
export function MetricsEditor({ form }: { form: UseFormReturn<Fields> }) {
  const { control, register, watch } = form;
  const { fields, append, remove } = useFieldArray({
    control,
    name: "metrics",
    keyName: "fieldKey",
  });
  const metricFields = (i: number) => {
    const field = (key: keyof Metric, required = false) => (
      <input
        aria-label={key + " " + (i + 1)}
        required={required}
        {...register(`metrics.${i}.${key}`)}
      />
    );
    return (
      <tr key={fields[i].fieldKey}>
        <td>{field("name", true)}</td>
        <td>{field("unit", true)}</td>
        <td>
          <select aria-label="Тип нормы" {...register(`metrics.${i}.mode`)}>
            <option value="MAX">не более</option>
            <option value="MIN">не менее</option>
            <option value="BAND">± допуск</option>
          </select>
        </td>
        <td>{field("norm", true)}</td>
        <td>
          {watch(`metrics.${i}.mode`) === "BAND"
            ? field("tolerance", true)
            : "—"}
        </td>
        <td>{field("min")}</td>
        <td>{field("max")}</td>
        <td>
          <button
            className="link"
            aria-label="Убрать показатель"
            type="button"
            onClick={() => remove(i)}
          >
            <Trash2 size={16} />
          </button>
        </td>
      </tr>
    );
  };
  return (
    <>
      <p>Количество во всей системе учитывается в тоннах.</p>
      <b>Показатели качества культуры</b>
      <div className={"table " + styles.metrics}>
        <table>
          <thead>
            <tr>
              {[
                "Показатель",
                "Ед.",
                "Тип нормы",
                "Норма",
                "Допуск ±",
                "Мин.",
                "Макс.",
                "",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>{fields.map((_, i) => metricFields(i))}</tbody>
        </table>
      </div>
      <button
        type="button"
        className="link"
        onClick={() =>
          append({
            name: "",
            unit: "%",
            mode: "MAX",
            norm: "",
            tolerance: "0",
            min: "0",
            max: "100",
          })
        }
      >
        + Добавить показатель
      </button>
      <div className="notice">
        Фактические значения сравниваются с нормами культуры. Отклонения не
        меняют цену. Минимум и максимум ограничивают ввод.
      </div>
    </>
  );
}
