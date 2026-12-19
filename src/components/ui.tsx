import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const buttonStyles = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:outline-indigo-600",
  secondary: "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
  danger: "bg-white text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50",
};

export function buttonClass(variant: keyof typeof buttonStyles = "primary") {
  return `inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[variant]}`;
}

export function LinkButton({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return <Link className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-xs ${className}`}>{children}</div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "warning";
}) {
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p
        className={`mt-2 text-2xl font-semibold tabular-nums ${tone === "warning" ? "text-amber-600" : "text-slate-900"}`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </Card>
  );
}

/** Table shell; wraps in a horizontally scrollable card. */
export function Table({ children }: { children: ReactNode }) {
  return (
    <Card className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">{children}</table>
    </Card>
  );
}

export function Th({ children, align = "left" }: { children?: ReactNode; align?: "left" | "right" }) {
  return (
    <th
      scope="col"
      className={`bg-slate-50 px-4 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase ${align === "right" ? "text-right" : "text-left"}`}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  align = "left",
  className = "",
}: {
  children?: ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  return (
    <td
      className={`px-4 py-3 whitespace-nowrap text-slate-700 ${align === "right" ? "text-right tabular-nums" : ""} ${className}`}
    >
      {children}
    </td>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-slate-500">
        {children}
      </td>
    </tr>
  );
}

const statusTones: Record<string, string> = {
  confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
  ordered: "bg-blue-50 text-blue-700 ring-blue-200",
  shipped: "bg-amber-50 text-amber-700 ring-amber-200",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  received: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  low: "bg-red-50 text-red-700 ring-red-200",
  unpaid: "bg-blue-50 text-blue-700 ring-blue-200",
  partial: "bg-amber-50 text-amber-700 ring-amber-200",
  overdue: "bg-red-50 text-red-700 ring-red-200",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  void: "bg-slate-100 text-slate-500 ring-slate-200",
  // CRM stages
  new: "bg-sky-50 text-sky-700 ring-sky-200",
  contacted: "bg-blue-50 text-blue-700 ring-blue-200",
  qualified: "bg-violet-50 text-violet-700 ring-violet-200",
  proposal: "bg-amber-50 text-amber-700 ring-amber-200",
  won: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  lost: "bg-slate-100 text-slate-600 ring-slate-200",
  // HR, manufacturing, projects
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-red-200",
  draft: "bg-slate-100 text-slate-600 ring-slate-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  inactive: "bg-slate-100 text-slate-500 ring-slate-200",
  planned: "bg-sky-50 text-sky-700 ring-sky-200",
  in_progress: "bg-amber-50 text-amber-700 ring-amber-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  on_hold: "bg-slate-100 text-slate-600 ring-slate-200",
  todo: "bg-slate-100 text-slate-600 ring-slate-200",
  doing: "bg-amber-50 text-amber-700 ring-amber-200",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  admin: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  manager: "bg-violet-50 text-violet-700 ring-violet-200",
  staff: "bg-slate-100 text-slate-600 ring-slate-200",
  ok: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusTones[tone] ?? statusTones.cancelled}`}
    >
      {typeof children === "string" ? children.replace(/_/g, " ") : children}
    </span>
  );
}

/** Pill links that filter a list by status (?status=...). */
export function StatusFilter({ path, statuses, active, label = "Filter by status" }: { path: string; statuses: readonly string[]; active?: string; label?: string }) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {[undefined, ...statuses].map((s) => {
        const on = s === active;
        return (
          <Link
            key={s ?? "all"}
            href={s ? `${path}/?status=${s}` : path}
            aria-current={on ? "page" : undefined}
            className={`rounded-full px-3 py-1 text-sm capitalize ring-1 ring-inset transition ${
              on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50"
            }`}
          >
            {s ? s.replace(/_/g, " ") : "All"}
          </Link>
        );
      })}
    </nav>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="mb-2 text-sm">
      <Link href={href} className="text-slate-500 hover:text-slate-800">
        ← {children}
      </Link>
    </div>
  );
}

export function SearchForm({
  placeholder,
  defaultValue,
  children,
}: {
  placeholder: string;
  defaultValue?: string;
  children?: ReactNode;
}) {
  return (
    <form className="mb-4 flex flex-wrap items-center gap-2" role="search">
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full max-w-xs rounded-md border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs ring-1 ring-slate-300 ring-inset placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-600"
      />
      {children}
      <button type="submit" className={buttonClass("secondary")}>
        Search
      </button>
    </form>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="mb-6 h-8 w-48 rounded bg-slate-200" />
      <Card className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-4 px-4 py-4">
            <div className="h-4 flex-1 rounded bg-slate-100" />
            <div className="h-4 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function NotFoundCard({ what, href }: { what: string; href: string }) {
  return (
    <Card className="mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="text-lg font-semibold text-slate-900">This {what} doesn&apos;t exist</h1>
      <p className="mt-2 text-sm text-slate-500">It may have been deleted, or the link is wrong.</p>
      <LinkButton href={href} variant="secondary" className="mt-6">
        Go back
      </LinkButton>
    </Card>
  );
}
