import { User } from "@/entities/user";
import { Directories } from "@/pages/catalog";
import { Refresh } from "@/pages/reconciliation";
import { Card } from "@/pages/stock-details";
import { StockForm } from "@/pages/stock-form";
import { Stocks } from "@/pages/stocks";
import { Accounts } from "@/pages/users";
import { Navigate, Route, Routes } from "react-router-dom";
export function AppRoutes({ me }: { me: User }) {
  const write = me.role !== "SALES";
  return (
    <Routes>
      <Route path="/stocks" element={<Stocks />} />
      <Route path="/stocks/:id" element={<Card />} />
      {write && (
        <>
          <Route path="/stocks/new" element={<StockForm />} />
          <Route path="/stocks/:id/:mode" element={<StockForm />} />
          <Route path="/refresh" element={<Refresh />} />
          <Route
            path="/catalog"
            element={<Navigate to="/catalog/suppliers" replace />}
          />
          <Route path="/catalog/:type" element={<Directories />} />
        </>
      )}
      {me.role === "ADMIN" && <Route path="/users" element={<Accounts />} />}
      <Route path="*" element={<Navigate to="/stocks" replace />} />
    </Routes>
  );
}
