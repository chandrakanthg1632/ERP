import { SectionLayout } from "@/components/section-layout";

const TABS = [
  { segment: null, href: "/manufacturing", label: "Work orders", also: ["work-orders"] },
  { segment: "boms", href: "/manufacturing/boms", label: "Bills of materials" },
];

export default function ManufacturingLayout({ children }: LayoutProps<"/manufacturing">) {
  return (
    <SectionLayout tabs={TABS} label="Manufacturing">
      {children}
    </SectionLayout>
  );
}
