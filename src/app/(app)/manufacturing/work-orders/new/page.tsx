import type { Metadata } from "next";
import { NewWorkOrderView } from "@/components/views/manufacturing";

export const metadata: Metadata = { title: "New work order" };

export default function Page() {
  return <NewWorkOrderView />;
}
