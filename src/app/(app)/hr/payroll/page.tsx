import type { Metadata } from "next";
import { PayrollListView } from "@/components/views/hr";

export const metadata: Metadata = { title: "Payroll" };

export default function Page() {
  return <PayrollListView />;
}
