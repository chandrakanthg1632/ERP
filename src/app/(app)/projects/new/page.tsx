import type { Metadata } from "next";
import { ProjectFormView } from "@/components/views/projects";

export const metadata: Metadata = { title: "New project" };

export default function Page() {
  return <ProjectFormView />;
}
