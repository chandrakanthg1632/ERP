import type { Metadata } from "next";
import { EmployeeFormView } from "@/components/views/hr";

export const metadata: Metadata = { title: "Add employee" };

export default function Page() {
  return <EmployeeFormView />;
}
