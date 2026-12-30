export type Item = {
  id: number;
  name: string;
  version: number;
  archived: boolean;
};
export type Supplier = Item & {
  region: string;
  inn: string;
  contact: string;
  phone: string;
  email: string;
};
export type Loading = Item & {
  supplierId: number;
  region: string;
  address: string;
};
export type Metric = {
  id?: number;
  name: string;
  unit: string;
  mode: "MAX" | "MIN" | "BAND";
  norm: string;
  tolerance: string;
  min: string | null;
  max: string | null;
};
export type Crop = Item & { metrics: Metric[] };
export type Delivery = Item & { kind: string; country: string };
export type Catalog = {
  suppliers: Supplier[];
  loading: Loading[];
  delivery: Delivery[];
  crops: Crop[];
};
export const tabs = {
  suppliers: "Поставщики",
  loading: "Точки погрузки",
  delivery: "Точки доставки",
  crops: "Номенклатура",
};
export const titles = {
  suppliers: "Новый поставщик",
  loading: "Новая точка погрузки",
  delivery: "Новая точка доставки",
  crops: "Новый товар",
};
export const deliveryKinds = [
  "Погранпереход ж/д",
  "Погранпереход авто",
  "Ж/д станция",
  "Станция за границей",
  "Морской порт",
  "Терминал / склад",
  "Иное",
];
export type Kind = keyof Catalog;
export type Row = Supplier | Loading | Delivery | Crop;
