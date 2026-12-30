import { Crop, Delivery, Kind, Loading, Supplier } from "@/entities/catalog";
import { normalize } from "@/shared/lib";
export type Fields = Omit<Supplier & Loading & Delivery & Crop, "id">;
export function payload(row: Partial<Fields>, type: Kind, archived: boolean) {
  const {
    name,
    version,
    region,
    address,
    inn,
    contact,
    phone,
    email,
    supplierId,
    kind,
    country,
  } = row;
  const base = { name, version, type, archived };
  switch (type) {
    case "suppliers":
      return { ...base, region, inn, contact, phone, email };
    case "loading":
      return { ...base, region, address, supplierId: Number(supplierId) };
    case "delivery":
      return { ...base, country, kind };
    case "crops":
      return {
        ...base,
        metrics: row.metrics!.map((m) => ({
          id: m.id,
          name: m.name,
          unit: m.unit,
          mode: m.mode,
          norm: normalize(m.norm),
          tolerance: m.mode === "BAND" ? normalize(m.tolerance) : "0",
          min: m.min ? normalize(m.min) : null,
          max: m.max ? normalize(m.max) : null,
        })),
      };
  }
}
