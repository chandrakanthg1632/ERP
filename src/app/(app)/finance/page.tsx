import type { Metadata } from "next";
import { FinanceOverview } from "@/components/views/finance";

export const metadata: Metadata = { title: "Finance" };

export default function Page() {
  return <FinanceOverview />;
}
