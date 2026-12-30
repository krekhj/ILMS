import { createContext, useContext } from "react";
import { Stock } from "./types";
export const StocksContext = createContext<Stock[] | null>(null);
export function useStocks() {
  const value = useContext(StocksContext);
  if (!value) throw new Error("Missing StocksContext");
  return value;
}
