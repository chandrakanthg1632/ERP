import type { Metadata } from "next";
import { DataView } from "@/components/views/settings";

export const metadata: Metadata = { title: "Data" };

export default function Page() {
  return <DataView />;
}
