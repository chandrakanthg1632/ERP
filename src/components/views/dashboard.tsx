"use client";

import Link from "next/link";
import { balanceDue } from "@/lib/finance";
import { formatDate, formatMoney, formatNumber, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { Badge, Card, EmptyRow, PageHeader, StatCard, Table, TableSkeleton, Td, Th } from "../ui";

/** Last six calendar months as YYYY-MM keys, oldest first. */
function lastSixMonths() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-US", { month: "short" }),
    };
  });
}

export function DashboardView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;

  const { salesOrders, purchaseOrders, products, customers } = data;
  const live = salesOrders.filter((o) => o.status !== "cancelled");
  const thisMonth = toDateInput().slice(0, 7);
  const revenueMonth = live.filter((o) => o.order_date.startsWith(thisMonth)).reduce((s, o) => s + o.total, 0);
  const openSales = salesOrders.filter((o) => o.status === "confirmed" || o.status === "shipped").length;
  const pendingPurchases = purchaseOrders.filter((o) => o.status === "ordered").length;
  const lowStock = products
    .filter((p) => p.stock_qty <= p.reorder_level)
    .sort((a, b) => a.stock_qty - a.reorder_level - (b.stock_qty - b.reorder_level));
  const inventoryValue = products.reduce((s, p) => s + p.stock_qty * p.cost_price, 0);
  const openLeadRows = data.leads.filter((l) => !["won", "lost"].includes(l.stage));
  const openLeads = openLeadRows.length;
  const openPipeline = openLeadRows.reduce((s, l) => s + l.value, 0);
  const receivable = data.invoices.filter((i) => i.kind === "receivable").reduce((s, i) => s + balanceDue(i, data.payments), 0);
  const wip = data.workOrders.filter((w) => w.status === "in_progress").length;
  const activeProjects = data.projects.filter((p) => p.status === "active").length;
  const staff = data.employees.filter((e) => e.active).length;
  const pendingLeave = data.leaves.filter((l) => l.status === "pending").length;

  const months = lastSixMonths().map((m) => ({
    ...m,
    revenue: live.filter((o) => o.order_date.startsWith(m.key)).reduce((s, o) => s + o.total, 0),
  }));
  const max = Math.max(...months.map((m) => m.revenue), 1);

  const customerName = new Map(customers.map((c) => [c.id, c.name]));
  const recent = [...salesOrders].sort((a, b) => b.order_date.localeCompare(a.order_date) || b.id - a.id).slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard" description="A snapshot of the whole business." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue this month" value={formatMoney(revenueMonth)} hint="Excludes cancelled orders" />
        <StatCard label="Open sales orders" value={formatNumber(openSales)} hint="Confirmed or shipped" />
        <StatCard label="Pending purchase orders" value={formatNumber(pendingPurchases)} hint="Awaiting receipt" />
        <StatCard
          label="Low-stock products"
          value={formatNumber(lowStock.length)}
          hint={`Inventory value ${formatMoney(inventoryValue)}`}
          tone={lowStock.length > 0 ? "warning" : "default"}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/crm" className="block rounded-xl transition hover:ring-2 hover:ring-indigo-200">
          <StatCard label="Open sales pipeline" value={formatMoney(openPipeline)} hint={`${openLeads} open lead${openLeads === 1 ? "" : "s"}`} />
        </Link>
        <Link href="/finance/invoices/?status=overdue" className="block rounded-xl transition hover:ring-2 hover:ring-indigo-200">
          <StatCard label="Owed by customers" value={formatMoney(receivable)} hint="Unpaid invoices" />
        </Link>
        <Link href="/manufacturing" className="block rounded-xl transition hover:ring-2 hover:ring-indigo-200">
          <StatCard label="Work orders in progress" value={formatNumber(wip)} hint={`${activeProjects} active project${activeProjects === 1 ? "" : "s"}`} />
        </Link>
        <Link href="/hr" className="block rounded-xl transition hover:ring-2 hover:ring-indigo-200">
          <StatCard label="Active employees" value={formatNumber(staff)} hint={pendingLeave ? `${pendingLeave} leave request${pendingLeave === 1 ? "" : "s"} to approve` : "No leave to approve"} />
        </Link>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Sales revenue, last 6 months</h2>
          <div className="mt-6 flex h-48 items-end gap-3 border-b border-slate-200 sm:gap-6" aria-hidden="true">
            {months.map((m) => (
              <div key={m.key} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="mx-auto w-full max-w-12 rounded-t bg-indigo-500 transition-colors group-hover:bg-indigo-600"
                  style={{ height: `${(m.revenue / max) * 100}%`, minHeight: m.revenue > 0 ? 4 : 0 }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-slate-900 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
                  {m.label}: {formatMoney(m.revenue)}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-3 text-center text-xs text-slate-500 sm:gap-6" aria-hidden="true">
            {months.map((m) => (
              <span key={m.key} className="flex-1">
                {m.label}
              </span>
            ))}
          </div>
          <table className="sr-only">
            <caption>Sales revenue by month</caption>
            <tbody>
              {months.map((m) => (
                <tr key={m.key}>
                  <th scope="row">{m.label}</th>
                  <td>{formatMoney(m.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Low stock</h2>
            <Link href="/products?low=1" className="text-sm text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">All products are above their reorder level.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {lowStock.slice(0, 5).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link href={`/products/view/?id=${p.id}`} className="block truncate text-sm font-medium text-slate-800 hover:text-indigo-600">
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {p.sku} · reorder at {p.reorder_level}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-red-600 tabular-nums">
                    {p.stock_qty} {p.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent sales orders</h2>
          <Link href="/sales-orders" className="text-sm text-indigo-600 hover:underline">
            View all
          </Link>
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th>Date</Th>
              <Th>Status</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {recent.length === 0 && <EmptyRow colSpan={5}>No sales orders yet.</EmptyRow>}
            {recent.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/sales-orders/view/?id=${o.id}`} className="font-medium text-indigo-600 hover:underline">
                    {o.order_no}
                  </Link>
                </Td>
                <Td>{customerName.get(o.party_id) ?? "—"}</Td>
                <Td>{formatDate(o.order_date)}</Td>
                <Td>
                  <Badge tone={o.status}>{o.status}</Badge>
                </Td>
                <Td align="right">{formatMoney(o.total)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}
