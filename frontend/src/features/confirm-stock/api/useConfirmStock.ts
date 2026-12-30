import { Stock } from "@/entities/stock";
import { api, StockCommand, useSave } from "@/shared/api";
export function useConfirmStock() {
  return useSave(
    (s: Stock) =>
      api("stocks/" + s.id, {
        action: "confirm",
        version: s.version,
      } satisfies StockCommand),
    () => {},
  );
}
