import type { Metadata } from "next";
import { CrmPipelineView } from "@/components/views/crm";

export const metadata: Metadata = { title: "CRM" };

export default function Page() {
  return <CrmPipelineView />;
}
