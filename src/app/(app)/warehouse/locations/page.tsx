import type { Metadata } from "next";
import { LocationsView } from "@/components/views/warehouse";

export const metadata: Metadata = { title: "Locations" };

export default function Page() {
  return <LocationsView />;
}
