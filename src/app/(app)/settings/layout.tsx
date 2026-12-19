import { SectionLayout } from "@/components/section-layout";

const TABS = [
  { segment: null, href: "/settings", label: "Company" },
  { segment: "users", href: "/settings/users", label: "Users" },
  { segment: "data", href: "/settings/data", label: "Data" },
];

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <SectionLayout tabs={TABS} label="Settings">
      {children}
    </SectionLayout>
  );
}
