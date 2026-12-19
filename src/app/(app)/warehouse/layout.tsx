import { SectionLayout } from "@/components/section-layout";

const TABS = [
  { segment: null, href: "/warehouse", label: "Stock by location" },
  { segment: "locations", href: "/warehouse/locations", label: "Locations" },
  { segment: "transfers", href: "/warehouse/transfers", label: "Transfer history" },
];

export default function WarehouseLayout({ children }: LayoutProps<"/warehouse">) {
  return (
    <SectionLayout tabs={TABS} label="Warehouse">
      {children}
    </SectionLayout>
  );
}
