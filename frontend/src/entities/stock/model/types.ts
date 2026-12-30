import type {
  Crop,
  Loading,
  Metric,
  Supplier,
} from "@/entities/catalog/@x/stock";
export type Movement = {
  id: number;
  kind: string;
  reason: string;
  at: string;
  actor: { name: string };
  before: string;
  after: string;
  oldPrice: string | null;
  price: string;
  priceDate: string;
  reservedBefore: string;
  reservedAfter: string;
  snapshot: {
    author: string;
    facts: Record<string, string>;
    metrics: Metric[];
    addedPhotos: number;
    supplier: string;
    loading: string;
    crop: string;
  };
};
export type Stock = {
  id: number;
  version: number;
  total: string;
  reserved: string;
  available: string;
  price: string;
  priceDate: string;
  confirmedAt: string;
  stale: boolean;
  loading: Loading & {
    supplier: Pick<Supplier, "id" | "name" | "archived" | "region"> & {
      phone?: string;
    };
  };
  crop: Crop;
  facts: Record<string, string>;
  photos: { id: number }[];
};
export type CardData = Stock & { movements: Movement[] };
