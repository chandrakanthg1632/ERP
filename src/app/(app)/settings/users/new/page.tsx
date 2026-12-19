import type { Metadata } from "next";
import { UserFormView } from "@/components/views/settings";

export const metadata: Metadata = { title: "Add user" };

export default function Page() {
  return <UserFormView />;
}
