import type { Metadata } from "next";
import { NewBomView } from "@/components/views/manufacturing";

export const metadata: Metadata = { title: "New bill of materials" };

export default function Page() {
  return <NewBomView />;
}
