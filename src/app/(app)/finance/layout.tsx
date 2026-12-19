import { SectionLayout } from "@/components/section-layout";

const TABS = [
  { segment: null, href: "/finance", label: "Overview" },
  { segment: "invoices", href: "/finance/invoices", label: "Invoices" },
  { segment: "bills", href: "/finance/bills", label: "Bills" },
  { segment: "expenses", href: "/finance/expenses", label: "Expenses" },
];

export default function FinanceLayout({ children }: LayoutProps<"/finance">) {
  return (
    <SectionLayout tabs={TABS} label="Finance">
      {children}
    </SectionLayout>
  );
}
