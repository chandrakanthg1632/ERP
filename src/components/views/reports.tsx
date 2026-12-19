"use client";

import { useState } from "react";
import { projectCost } from "@/lib/project-actions";
import { formatMoney, formatNumber, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { LEAD_STAGES, type ErpState } from "@/lib/types";
import { Card, PageHeader, TableSkeleton, buttonClass } from "../ui";

type Cell = string | number;
type Col = { label: string; money?: boolean; num?: boolean };
type Report = { title: string; note?: string; cols: Col[]; rows: Cell[][]; total?: Cell[] };

const PERIODS = [
  { id: "month", label: "This month" },
  { id: "3m", label: "Last 3 months" },
  { id: "12m", label: "Last 12 months" },
  { id: "all", label: "All time" },
] as const;
type Period = (typeof PERIODS)[number]["id"];

function periodStart(p: Period) {
  const now = new Date();
  if (p === "all") return "0000-00-00";
  if (p === "month") return toDateInput(new Date(now.getFullYear(), now.getMonth(), 1));
  const months = p === "3m" ? 3 : 12;
  return toDateInput(new Date(now.getFullYear(), now.getMonth() - months + 1, 1));
}

const sum = (rows: Cell[][], i: number) => rows.reduce((t, r) => t + (Number(r[i]) || 0), 0);

function build(data: ErpState, from: string): Record<string, Report[]> {
  const inRange = (d: string) => d >= from;
  const product = new Map(data.products.map((p) => [p.id, p]));
  const sales = data.salesOrders.filter((o) => o.status !== "cancelled" && inRange(o.order_date));
  const purchases = data.purchaseOrders.filter((o) => o.status !== "cancelled" && inRange(o.order_date));

  // --- Sales
  const byProduct = new Map<number, { qty: number; revenue: number }>();
  for (const o of sales)
    for (const i of o.items) {
      const r = byProduct.get(i.product_id) ?? { qty: 0, revenue: 0 };
      r.qty += i.quantity;
      r.revenue += i.line_total;
      byProduct.set(i.product_id, r);
    }
  const productRows: Cell[][] = [...byProduct]
    .map(([pid, r]) => {
      const cost = r.qty * (product.get(pid)?.cost_price ?? 0);
      return [product.get(pid)?.name ?? "Deleted product", r.qty, r.revenue, cost, r.revenue - cost];
    })
    .sort((a, b) => Number(b[2]) - Number(a[2]));
  const customer = new Map(data.customers.map((c) => [c.id, c.name]));
  const byCustomer = new Map<number, { n: number; total: number }>();
  for (const o of sales) {
    const r = byCustomer.get(o.party_id) ?? { n: 0, total: 0 };
    r.n++;
    r.total += o.total;
    byCustomer.set(o.party_id, r);
  }
  const customerRows: Cell[][] = [...byCustomer].map(([id, r]) => [customer.get(id) ?? "Deleted customer", r.n, r.total, r.total / r.n]).sort((a, b) => Number(b[2]) - Number(a[2]));

  // --- Purchasing
  const supplier = new Map(data.suppliers.map((c) => [c.id, c.name]));
  const bySupplier = new Map<number, { n: number; total: number; open: number }>();
  for (const o of purchases) {
    const r = bySupplier.get(o.party_id) ?? { n: 0, total: 0, open: 0 };
    r.n++;
    r.total += o.total;
    if (o.status === "ordered") r.open += o.total;
    bySupplier.set(o.party_id, r);
  }
  const supplierRows: Cell[][] = [...bySupplier].map(([id, r]) => [supplier.get(id) ?? "Deleted supplier", r.n, r.total, r.open]).sort((a, b) => Number(b[2]) - Number(a[2]));

  // --- Inventory
  const stockRows: Cell[][] = [...data.products]
    .sort((a, b) => b.stock_qty * b.cost_price - a.stock_qty * a.cost_price)
    .map((p) => [p.sku, p.name, p.stock_qty, p.stock_qty * p.cost_price, p.stock_qty * p.sale_price, p.stock_qty <= p.reorder_level ? "Reorder" : "OK"]);
  const moveRows: Cell[][] = [...data.products].map((p) => {
    const m = data.movements.filter((x) => x.product_id === p.id && inRange(x.created_at.slice(0, 10)));
    const inn = m.filter((x) => x.quantity > 0).reduce((t, x) => t + x.quantity, 0);
    const out = m.filter((x) => x.quantity < 0).reduce((t, x) => t - x.quantity, 0);
    return [p.name, inn, out, inn - out];
  });

  // --- Finance
  const live = data.invoices.filter((i) => !i.voided);
  const months = [...new Set([...live.map((i) => i.issue_date.slice(0, 7)), ...data.expenses.map((e) => e.date.slice(0, 7))])]
    .filter((m) => `${m}-31` >= from)
    .sort();
  const pnlRows: Cell[][] = months.map((m) => {
    const rev = live.filter((i) => i.kind === "receivable" && i.issue_date.startsWith(m)).reduce((t, i) => t + i.subtotal, 0);
    const pur = live.filter((i) => i.kind === "payable" && i.issue_date.startsWith(m)).reduce((t, i) => t + i.subtotal, 0);
    const exp = data.expenses.filter((e) => e.date.startsWith(m)).reduce((t, e) => t + e.amount, 0);
    return [m, rev, pur, exp, rev - pur - exp];
  });
  const expenseByCat = new Map<string, number>();
  for (const e of data.expenses.filter((x) => inRange(x.date))) expenseByCat.set(e.category, (expenseByCat.get(e.category) ?? 0) + e.amount);
  const expenseRows: Cell[][] = [...expenseByCat].sort((a, b) => b[1] - a[1]).map(([c, a]) => [c, a]);

  // --- HR
  const depts = new Map<string, { n: number; pay: number }>();
  for (const e of data.employees.filter((x) => x.active)) {
    const r = depts.get(e.department) ?? { n: 0, pay: 0 };
    r.n++;
    r.pay += e.salary;
    depts.set(e.department, r);
  }
  const deptRows: Cell[][] = [...depts].sort((a, b) => b[1].pay - a[1].pay).map(([d, r]) => [d, r.n, r.pay, r.pay * 12]);
  const payrollRows: Cell[][] = data.payrollRuns
    .filter((r) => `${r.period}-31` >= from)
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((r) => [r.period, r.payslips.length, r.payslips.reduce((t, p) => t + p.gross, 0), r.payslips.reduce((t, p) => t + p.net, 0), r.status]);

  // --- CRM
  const leads = data.leads.filter((l) => inRange(l.created_at.slice(0, 10)));
  const stageRows: Cell[][] = LEAD_STAGES.map((s) => {
    const rows = leads.filter((l) => l.stage === s);
    return [s, rows.length, rows.reduce((t, l) => t + l.value, 0)];
  });
  const sources = [...new Set(leads.map((l) => l.source))];
  const sourceRows: Cell[][] = sources.map((src) => {
    const rows = leads.filter((l) => l.source === src);
    const won = rows.filter((l) => l.stage === "won").length;
    const closed = won + rows.filter((l) => l.stage === "lost").length;
    return [src, rows.length, won, closed ? `${Math.round((won / closed) * 100)}%` : "—"];
  });

  // --- Projects
  const projectRows: Cell[][] = data.projects.map((p) => {
    const c = projectCost(data, p.id);
    const tasks = data.tasks.filter((t) => t.project_id === p.id);
    return [p.name, p.status.replace("_", " "), `${tasks.filter((t) => t.status === "done").length}/${tasks.length}`, c.hours, p.budget, c.cost, p.budget - c.cost];
  });

  const totalRow = (rows: Cell[][], cols: Col[], label = "Total"): Cell[] => cols.map((c, i) => (i === 0 ? label : c.money || c.num ? sum(rows, i) : ""));
  const mk = (title: string, cols: Col[], rows: Cell[][], opts: { total?: boolean; note?: string } = {}): Report => ({
    title,
    cols,
    rows,
    total: opts.total && rows.length ? totalRow(rows, cols) : undefined,
    note: opts.note,
  });

  return {
    Sales: [
      mk("Sales by product", [{ label: "Product" }, { label: "Qty sold", num: true }, { label: "Revenue", money: true }, { label: "Cost", money: true }, { label: "Gross margin", money: true }], productRows, { total: true, note: "Cost uses each product's current cost price." }),
      mk("Sales by customer", [{ label: "Customer" }, { label: "Orders", num: true }, { label: "Revenue", money: true }, { label: "Average order", money: true }], customerRows, { total: false }),
    ],
    Purchasing: [mk("Purchases by supplier", [{ label: "Supplier" }, { label: "Orders", num: true }, { label: "Spend", money: true }, { label: "Awaiting delivery", money: true }], supplierRows, { total: true })],
    Inventory: [
      mk("Stock valuation (today)", [{ label: "SKU" }, { label: "Product" }, { label: "In stock", num: true }, { label: "Value at cost", money: true }, { label: "Value at price", money: true }, { label: "Status" }], stockRows, { total: true }),
      mk("Stock movement", [{ label: "Product" }, { label: "In", num: true }, { label: "Out", num: true }, { label: "Net change", num: true }], moveRows, { total: true }),
    ],
    Finance: [
      mk("Profit & loss by month", [{ label: "Month" }, { label: "Revenue", money: true }, { label: "Purchases", money: true }, { label: "Expenses", money: true }, { label: "Net", money: true }], pnlRows, { total: true, note: "Invoice and bill amounts before tax, by issue date." }),
      mk("Expenses by category", [{ label: "Category" }, { label: "Amount", money: true }], expenseRows, { total: true }),
    ],
    HR: [
      mk("Headcount and pay by department (today)", [{ label: "Department" }, { label: "Staff", num: true }, { label: "Monthly pay", money: true }, { label: "Yearly pay", money: true }], deptRows, { total: true }),
      mk("Payroll runs", [{ label: "Month" }, { label: "Staff", num: true }, { label: "Gross", money: true }, { label: "Net", money: true }, { label: "Status" }], payrollRows, { total: true }),
    ],
    CRM: [
      mk("Pipeline by stage", [{ label: "Stage" }, { label: "Leads", num: true }, { label: "Value", money: true }], stageRows, { total: true, note: "Leads created in the selected period." }),
      mk("Lead sources", [{ label: "Source" }, { label: "Leads", num: true }, { label: "Won", num: true }, { label: "Win rate" }], sourceRows),
    ],
    Projects: [
      mk("Project budget vs labour cost (all time)", [{ label: "Project" }, { label: "Status" }, { label: "Tasks done" }, { label: "Hours", num: true }, { label: "Budget", money: true }, { label: "Labour cost", money: true }, { label: "Remaining", money: true }], projectRows, { total: true }),
    ],
  };
}

function toCsv(r: Report) {
  const esc = (c: Cell) => (typeof c === "number" ? String(Math.round(c * 100) / 100) : /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  return [r.cols.map((c) => c.label), ...r.rows, ...(r.total ? [r.total] : [])].map((row) => row.map(esc).join(",")).join("\n");
}

function download(r: Report) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toCsv(r)], { type: "text/csv" }));
  a.download = `${r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function ReportTable({ r }: { r: Report }) {
  const fmt = (c: Cell, col: Col) => (typeof c === "number" ? (col.money ? formatMoney(c) : formatNumber(Math.round(c * 100) / 100)) : c);
  const right = (col: Col) => col.money || col.num;
  return (
    <section className="mb-8 break-inside-avoid">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{r.title}</h2>
          {r.note && <p className="text-xs text-slate-500">{r.note}</p>}
        </div>
        <button type="button" onClick={() => download(r)} className={`${buttonClass("secondary")} px-2.5 py-1.5 text-xs print:hidden`}>
          Download CSV
        </button>
      </div>
      <Card className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead>
            <tr>
              {r.cols.map((c) => (
                <th key={c.label} scope="col" className={`bg-slate-50 px-4 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase ${right(c) ? "text-right" : "text-left"}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {r.rows.length === 0 && (
              <tr>
                <td colSpan={r.cols.length} className="px-4 py-8 text-center text-slate-500">
                  Nothing in this period.
                </td>
              </tr>
            )}
            {r.rows.map((row, i) => (
              <tr key={i}>
                {row.map((c, j) => (
                  <td key={j} className={`px-4 py-2.5 whitespace-nowrap text-slate-700 ${right(r.cols[j]) ? "text-right tabular-nums" : ""} ${typeof c === "number" && c < 0 ? "text-red-600" : ""}`}>
                    {fmt(c, r.cols[j])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {r.total && (
            <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-900">
              <tr>
                {r.total.map((c, j) => (
                  <td key={j} className={`px-4 py-2.5 ${right(r.cols[j]) ? "text-right tabular-nums" : ""}`}>
                    {fmt(c, r.cols[j])}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </Card>
    </section>
  );
}

export function ReportsView() {
  const data = useErpData();
  const [period, setPeriod] = useState<Period>("12m");
  const [tab, setTab] = useState("Sales");
  if (!data) return <TableSkeleton />;
  const reports = build(data, periodStart(period));

  return (
    <>
      <PageHeader
        title="Reports"
        description={`${data.settings.company_name} · ${PERIODS.find((p) => p.id === period)!.label.toLowerCase()}`}
        actions={
          <>
            <label className="flex items-center gap-2 text-sm text-slate-600 print:hidden">
              Period
              <select value={period} onChange={(e) => setPeriod(e.target.value as Period)} className="rounded-md border-0 bg-white py-1.5 pr-8 pl-3 text-sm shadow-xs ring-1 ring-slate-300 ring-inset">
                {PERIODS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" onClick={() => window.print()} className={`${buttonClass("secondary")} print:hidden`}>
              Print
            </button>
          </>
        }
      />
      <div role="tablist" aria-label="Report area" className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 print:hidden">
        {Object.keys(reports).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition ${
              tab === k ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={tab}>
        {reports[tab].map((r) => (
          <ReportTable key={r.title} r={r} />
        ))}
      </div>
    </>
  );
}
