"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** `also`: other URL segments that should highlight this tab (e.g. detail pages). */
export type SectionTab = { segment: string | null; href: string; label: string; also?: string[] };

/** Tab bar for a module's sub-pages; the active tab comes from the URL segment below the module's base path. */
export function SectionTabs({ tabs, label }: { tabs: SectionTab[]; label: string }) {
  const base = tabs.find((t) => t.segment === null)?.href ?? "";
  const rest = usePathname().slice(base.length).split("/").filter(Boolean);
  return <SectionTabLinks tabs={tabs} label={label} segment={rest[0] ?? null} />;
}

/** segment: undefined = not known yet (nothing highlighted). Use as the Suspense fallback. */
export function SectionTabLinks({ tabs, label, segment }: { tabs: SectionTab[]; label: string; segment?: string | null }) {
  return (
    <nav aria-label={label} className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => {
        const active = segment !== undefined && (t.segment === segment || (segment !== null && !!t.also?.includes(segment)));
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition ${
              active ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
