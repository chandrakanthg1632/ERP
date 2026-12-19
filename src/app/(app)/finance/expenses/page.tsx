import type { Metadata } from "next";
import { ExpensesView } from "@/components/views/finance";

export const metadata: Metadata = { title: "Expenses" };

export default function Page() {
  return <ExpensesView />;
}
