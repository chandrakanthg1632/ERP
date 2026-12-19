import type { Metadata } from "next";
import { LeadFormView } from "@/components/views/crm";

export const metadata: Metadata = { title: "New lead" };

export default function Page() {
  return <LeadFormView />;
}
