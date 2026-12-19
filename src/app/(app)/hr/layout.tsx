import { SectionLayout } from "@/components/section-layout";

const TABS = [
  { segment: null, href: "/hr", label: "Employees", also: ["employees"] },
  { segment: "leave", href: "/hr/leave", label: "Leave" },
  { segment: "payroll", href: "/hr/payroll", label: "Payroll" },
];

export default function HrLayout({ children }: LayoutProps<"/hr">) {
  return (
    <SectionLayout tabs={TABS} label="HR & Payroll">
      {children}
    </SectionLayout>
  );
}
