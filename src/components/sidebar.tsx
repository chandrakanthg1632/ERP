"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useErpData } from "@/lib/store";

type Item = { href: string; label: string; icon: string };

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10" },
      { href: "/reports", label: "Reports", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/crm", label: "CRM", icon: "M3 4h18l-7 8v6l-4 2v-8L3 4z" },
      { href: "/sales-orders", label: "Sales Orders", icon: "M3 3h2l2 12h11l2-8H6M9 20a1 1 0 100-2 1 1 0 000 2zm9 0a1 1 0 100-2 1 1 0 000 2z" },
      { href: "/customers", label: "Customers", icon: "M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0" },
    ],
  },
  {
    title: "Purchasing",
    items: [
      { href: "/purchase-orders", label: "Purchase Orders", icon: "M4 4h16v4H4zM6 8v12h12V8M10 12h4" },
      { href: "/suppliers", label: "Suppliers", icon: "M3 21V9l9-6 9 6v12M9 21v-6h6v6" },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/products", label: "Products", icon: "M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8" },
      { href: "/inventory", label: "Inventory", icon: "M4 6h16M4 12h16M4 18h10" },
      { href: "/warehouse", label: "Warehouse", icon: "M2 21V8l10-5 10 5v13M6 21v-8h12v8M6 17h12" },
      { href: "/manufacturing", label: "Manufacturing", icon: "M2 20h20V9l-6 4V9l-6 4V4H2zM6 16h2M11 16h2M16 16h2" },
      { href: "/projects", label: "Projects", icon: "M3 6h7v14H3zM14 6h7v8h-7zM3 3h18" },
    ],
  },
  {
    title: "Finance & people",
    items: [
      { href: "/finance", label: "Finance", icon: "M12 3a9 9 0 100 18 9 9 0 000-18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5v11" },
      { href: "/hr", label: "HR & Payroll", icon: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M17 11a3 3 0 100-6M22 21a6 6 0 00-4-5.6" },
    ],
  },
  {
    title: "Admin",
    items: [{ href: "/settings", label: "Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 003 15H3a2 2 0 110-4h.1a1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 0010 4.1V4a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 001.2 2.9h.1a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" }],
  },
];

/** Main navigation; the active link is the first segment of the current URL. */
export function Sidebar() {
  return <NavLinks segment={usePathname().split("/")[1] || null} />;
}

/** segment: undefined = unknown yet (no link highlighted). */
export function NavLinks({ segment }: { segment?: string | null }) {
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
      {SECTIONS.map((section) => (
        <div key={section.title} className="mb-3">
          <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{section.title}</p>
          {section.items.map((item) => {
            const active = segment !== undefined && item.href === `/${segment}`;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition lg:py-1.5 ${
                  active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-4.5 shrink-0" aria-hidden="true">
                  <path d={item.icon} />
                </svg>
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Company name from Settings (shown under the ERP logo). */
export function CompanyName() {
  const data = useErpData();
  return <span className="truncate text-xs font-medium text-slate-500">{data?.settings.company_name ?? "\u00a0"}</span>;
}
