import { createContext, useContext } from "react";
import { Catalog } from "./types";
export const CatalogContext = createContext<Catalog | null>(null);
export function useCatalog() {
  const value = useContext(CatalogContext);
  if (!value) throw new Error("Missing CatalogContext");
  return value;
}
