import type { Metadata } from "next";
import { BomListView } from "@/components/views/manufacturing";

export const metadata: Metadata = { title: "Bills of materials" };

export default function Page() {
  return <BomListView />;
}
