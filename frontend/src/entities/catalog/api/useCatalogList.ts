import { useList } from "@/shared/api";
import { Catalog } from "../model/types";
export const useCatalogList = (enabled: boolean) =>
  useList<Catalog>("catalog", enabled);
