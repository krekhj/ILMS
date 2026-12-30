import { useList } from "@/shared/api";
import { CardData, Stock } from "../model/types";
export function useStock(id?: string) {
  return useList<CardData>("stocks/" + id, !!id);
}
export function useStockList() {
  return useList<Stock[]>("stocks");
}
