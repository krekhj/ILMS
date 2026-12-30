import { StockDetails, writeStock } from "@/entities/stock";
import { normalize } from "@/shared/lib";
type Position = {
  supplierId: string;
  loadingId: string;
  cropId: string;
  total: string;
  price: string;
};
export function createStock(
  form: Position,
  details: StockDetails,
  files: File[],
) {
  return writeStock(
    {
      ...details,
      price: normalize(form.price),
      supplierId: +form.supplierId,
      loadingId: +form.loadingId,
      cropId: +form.cropId,
      total: normalize(form.total),
    },
    files,
  );
}
