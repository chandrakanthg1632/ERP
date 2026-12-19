import type { ReactNode } from "react";
import { SectionTabs, type SectionTab } from "./section-tabs";

/** Layout wrapper that puts a module's tab bar above its pages. */
export function SectionLayout({ tabs, label, children }: { tabs: SectionTab[]; label: string; children: ReactNode }) {
  return (
    <>
      <SectionTabs tabs={tabs} label={label} />
      {children}
    </>
  );
}
