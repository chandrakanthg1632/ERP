import type { Metadata } from "next";
import { WarehouseStockView } from "@/components/views/warehouse";

export const metadata: Metadata = { title: "Warehouse" };

export default function Page() {
  return <WarehouseStockView />;
}
