import { useStock } from "@/entities/stock";
import { ErrorBox } from "@/shared/ui";
import { EditStock } from "@/widgets/stock-editor";
import { Navigate, useParams } from "react-router-dom";
export function StockForm() {
  const { id, mode } = useParams();
  const { data, error } = useStock(id);
  if (id && !data) return <ErrorBox error={error} />;
  if (id && mode !== "receive" && mode !== "edit")
    return <Navigate to="/stocks" />;
  return <EditStock old={data} mode={mode} />;
}
