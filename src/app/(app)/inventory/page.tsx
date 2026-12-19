import type { Metadata } from "next";
import { InventoryView } from "@/components/views/products";

export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return <InventoryView />;
}
