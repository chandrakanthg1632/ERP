"use client";

import Link from "next/link";
import { deleteExpense, deletePayment, createInvoice, voidInvoice } from "@/lib/finance-actions";
import { INVOICE_CFG, INVOICE_STATUSES, amountPaid, balanceDue, invoiceForOrder, invoiceStatus, round2 } from "@/lib/finance";
import { formatDate, formatMoney, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import type { ErpState, Invoice, InvoiceKind } from "@/lib/types";
import { ActionButton } from "../action-button";
import { ExpenseForm, InvoiceForm, PaymentForm } from "../finance-forms";
import { Badge, Card, EmptyRow, LinkButton, NotFoundCard, PageHeader, StatCard, Table, TableSkeleton, Td, Th } from "../ui";

const DAY = 86_400_000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

function partyNames(data: ErpState, kind: InvoiceKind) {
  return new Map(data[INVOICE_CFG[kind].partyKind].map((p) => [p.id, p.name]));
}

/* ---------- Overview ---------- */

function lastMonths(n: number) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1) + i, 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-US", { month: "short", year: "numeric" }),
    };
  });
}

const AGING = [
  { label: "Not yet due", min: -Infinity, max: 0 },
  { label: "1–30 days", min: 1, max: 30 },
  { label: "31–60 days", min: 31, max: 60 },
  { label: "61–90 days", min: 61, max: 90 },
  { label: "Over 90 days", min: 91, max: Infinity },
];

export function FinanceOverview() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const { invoices, payments, expenses } = data;
  const today = toDateInput();
  const month = today.slice(0, 7);
  const live = invoices.filter((i) => !i.voided);
  const byId = new Map(invoices.map((i) => [i.id, i]));

  const outstanding = (kind: InvoiceKind) => live.filter((i) => i.kind === kind).reduce((s, i) => s + balanceDue(i, payments), 0);
  const overdue = live.filter((i) => i.kind === "receivable" && invoiceStatus(i, payments, today) === "overdue");
  const paymentsIn = payments.filter((p) => byId.get(p.invoice_id)?.kind === "receivable");
  const paymentsOut = payments.filter((p) => byId.get(p.invoice_id)?.kind === "payable");
  const sum = (rows: { amount: number }[]) => rows.reduce((s, r) => s + r.amount, 0);
  const inMonth = <T extends { date: string }>(rows: T[], key = month) => rows.filter((r) => r.date.startsWith(key));
  const cashIn = sum(inMonth(paymentsIn));
  const cashOut = sum(inMonth(paymentsOut)) + sum(inMonth(expenses));

  const pnl = lastMonths(6).map((m) => {
    const revenue = live
      .filter((i) => i.kind === "receivable" && i.issue_date.startsWith(m.key))
      .reduce((s, i) => s + i.subtotal, 0);
    const purchases = live
      .filter((i) => i.kind === "payable" && i.issue_date.startsWith(m.key))
      .reduce((s, i) => s + i.subtotal, 0);
    const exp = sum(inMonth(expenses, m.key));
    return { ...m, revenue, purchases, expenses: exp, net: round2(revenue - purchases - exp) };
  });
  const totals = pnl.reduce(
    (t, m) => ({
      revenue: t.revenue + m.revenue,
      purchases: t.purchases + m.purchases,
      expenses: t.expenses + m.expenses,
      net: t.net + m.net,
    }),
    { revenue: 0, purchases: 0, expenses: 0, net: 0 },
  );

  const aging = AGING.map((b) => ({
    ...b,
    amount: live
      .filter((i) => i.kind === "receivable")
      .filter((i) => {
        const late = daysBetween(i.due_date, today);
        return late >= b.min && late <= b.max;
      })
      .reduce((s, i) => s + balanceDue(i, payments), 0),
  }));
  const agingMax = Math.max(...aging.map((a) => a.amount), 1);

  const customer = partyNames(data, "receivable");
  const supplier = partyNames(data, "payable");
  const recent = [
    ...payments.map((p) => {
      const inv = byId.get(p.invoice_id);
      const incoming = inv?.kind === "receivable";
      return {
        key: `p${p.id}`,
        date: p.date,
        what: inv ? `${inv.invoice_no} · ${(incoming ? customer : supplier).get(inv.party_id) ?? ""}` : "Payment",
        href: inv ? `${INVOICE_CFG[inv.kind].path}/view/?id=${inv.id}` : undefined,
        amount: incoming ? p.amount : -p.amount,
      };
    }),
    ...expenses.map((e) => ({
      key: `e${e.id}`,
      date: e.date,
      what: `${e.category} · ${e.description}`,
      href: "/finance/expenses",
      amount: -e.amount,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  return (
    <>
      <PageHeader title="Finance" description="Money owed, money due, and how the business is doing." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Owed to you"
          value={formatMoney(outstanding("receivable"))}
          hint={overdue.length ? `${overdue.length} overdue invoice${overdue.length === 1 ? "" : "s"}` : "Nothing overdue"}
          tone={overdue.length ? "warning" : "default"}
        />
        <StatCard label="You owe suppliers" value={formatMoney(outstanding("payable"))} hint="Unpaid bills" />
        <StatCard label="Cash in this month" value={formatMoney(cashIn)} hint="Customer payments" />
        <StatCard label="Cash out this month" value={formatMoney(cashOut)} hint="Bills paid and expenses" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Profit &amp; loss, last 6 months</h2>
          <Table>
            <thead>
              <tr>
                <Th>Month</Th>
                <Th align="right">Revenue</Th>
                <Th align="right">Purchases</Th>
                <Th align="right">Expenses</Th>
                <Th align="right">Net</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {pnl.map((m) => (
                <tr key={m.key}>
                  <Td>{m.label}</Td>
                  <Td align="right">{formatMoney(m.revenue)}</Td>
                  <Td align="right">{formatMoney(m.purchases)}</Td>
                  <Td align="right">{formatMoney(m.expenses)}</Td>
                  <Td align="right" className={`font-medium ${m.net < 0 ? "text-red-600" : "text-emerald-700"}`}>
                    {formatMoney(m.net)}
                  </Td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
              <tr>
                <Td>Total</Td>
                <Td align="right">{formatMoney(totals.revenue)}</Td>
                <Td align="right">{formatMoney(totals.purchases)}</Td>
                <Td align="right">{formatMoney(totals.expenses)}</Td>
                <Td align="right" className={totals.net < 0 ? "text-red-600" : "text-emerald-700"}>
                  {formatMoney(totals.net)}
                </Td>
              </tr>
            </tfoot>
          </Table>
          <p className="mt-2 text-xs text-slate-400">
            Revenue and purchases use invoice and bill amounts before tax, by issue date.
          </p>
        </div>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Receivables by age</h2>
          <p className="mt-1 text-xs text-slate-500">Unpaid customer balances, by days past due.</p>
          <ul className="mt-4 space-y-3">
            {aging.map((a, i) => (
              <li key={a.label}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">{a.label}</span>
                  <span className="font-medium text-slate-900 tabular-nums">{formatMoney(a.amount)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${i === 0 ? "bg-emerald-500" : i === 1 ? "bg-amber-400" : "bg-red-500"}`}
                    style={{ width: `${(a.amount / agingMax) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <h2 className="mt-8 mb-3 text-base font-semibold text-slate-900">Recent money in and out</h2>
      <Table>
        <thead>
          <tr>
            <Th>Date</Th>
            <Th>Details</Th>
            <Th align="right">Amount</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {recent.length === 0 && <EmptyRow colSpan={3}>No payments or expenses yet.</EmptyRow>}
          {recent.map((r) => (
            <tr key={r.key}>
              <Td>{formatDate(r.date)}</Td>
              <Td>
                {r.href ? (
                  <Link href={r.href} className="hover:text-indigo-600">
                    {r.what}
                  </Link>
                ) : (
                  r.what
                )}
              </Td>
              <Td align="right" className={`font-medium ${r.amount < 0 ? "text-slate-900" : "text-emerald-700"}`}>
                {r.amount > 0 ? "+" : "−"}
                {formatMoney(Math.abs(r.amount))}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

/* ---------- Invoices & bills ---------- */

export function InvoiceListView({ kind, status: requested }: { kind: InvoiceKind; status?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const c = INVOICE_CFG[kind];
  const today = toDateInput();
  const status = requested && (INVOICE_STATUSES as readonly string[]).includes(requested) ? requested : undefined;
  const party = partyNames(data, kind);
  const rows = data.invoices
    .filter((i) => i.kind === kind)
    .map((i) => ({ ...i, status: invoiceStatus(i, data.payments, today), balance: balanceDue(i, data.payments) }))
    .filter((i) => !status || i.status === status)
    .sort((a, b) => b.issue_date.localeCompare(a.issue_date) || b.id - a.id);
  const owed = rows.reduce((s, r) => s + r.balance, 0);

  return (
    <>
      <PageHeader
        title={c.title}
        description={`${rows.length} ${rows.length === 1 ? c.singular : c.title.toLowerCase()} · ${formatMoney(owed)} outstanding`}
        actions={<LinkButton href={`${c.path}/new`}>New {c.singular}</LinkButton>}
      />
      <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...INVOICE_STATUSES].map((s) => {
          const active = s === status;
          return (
            <Link
              key={s ?? "all"}
              href={s ? `${c.path}/?status=${s}` : c.path}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-sm capitalize ring-1 ring-inset transition ${
                active ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50"
              }`}
            >
              {s ?? "All"}
            </Link>
          );
        })}
      </nav>
      <Table>
        <thead>
          <tr>
            <Th>Number</Th>
            <Th>{c.party}</Th>
            <Th>Issued</Th>
            <Th>Due</Th>
            <Th>Status</Th>
            <Th align="right">Total</Th>
            <Th align="right">Balance</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.length === 0 && (
            <EmptyRow colSpan={7}>
              {status ? `No ${status} ${c.title.toLowerCase()}.` : `No ${c.title.toLowerCase()} yet.`}
            </EmptyRow>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`${c.path}/view/?id=${r.id}`} className="font-medium text-indigo-600 hover:underline">
                  {r.invoice_no}
                </Link>
              </Td>
              <Td>{party.get(r.party_id) ?? "—"}</Td>
              <Td>{formatDate(r.issue_date)}</Td>
              <Td className={r.status === "overdue" ? "font-medium text-red-600" : ""}>{formatDate(r.due_date)}</Td>
              <Td>
                <Badge tone={r.status}>{r.status}</Badge>
              </Td>
              <Td align="right">{formatMoney(r.total)}</Td>
              <Td align="right" className="font-medium text-slate-900">
                {formatMoney(r.balance)}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

export function NewInvoiceView({ kind, orderId }: { kind: InvoiceKind; orderId?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const c = INVOICE_CFG[kind];
  const orders = data[c.ordersKey]
    .filter((o) => o.status !== "cancelled" && !invoiceForOrder(data.invoices, kind, o.id))
    .sort((a, b) => b.order_date.localeCompare(a.order_date));
  const ordersLabel = kind === "receivable" ? "sales orders" : "purchase orders";

  return (
    <>
      <PageHeader
        title={`New ${c.singular}`}
        description={`Raise a${kind === "receivable" ? "n" : ""} ${c.singular} for one of your ${ordersLabel}. Amounts come from the order.`}
      />
      {orders.length === 0 ? (
        <Card className="p-6 text-sm text-slate-600">
          Every open {ordersLabel.slice(0, -1)} already has a{kind === "receivable" ? "n" : ""} {c.singular}.{" "}
          <Link href={`${c.orderPath}/new`} className="text-indigo-600 hover:underline">
            Create a new order
          </Link>
        </Card>
      ) : (
        <InvoiceForm
          action={createInvoice.bind(null, kind)}
          orders={orders}
          partyName={partyNames(data, kind)}
          partyLabel={c.party}
          defaultOrderId={orders.some((o) => o.id === orderId) ? orderId : undefined}
          defaultTaxRate={kind === "receivable" ? data.settings.default_tax_rate : 0}
          paymentTermsDays={data.settings.payment_terms_days}
          cancelHref={c.path}
        />
      )}
    </>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
      <div className="mt-1 text-slate-900">{children}</div>
    </div>
  );
}

export function InvoiceDetailView({ kind, id }: { kind: InvoiceKind; id: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const c = INVOICE_CFG[kind];
  const invoice: Invoice | undefined = data.invoices.find((i) => i.id === id && i.kind === kind);
  if (!invoice) return <NotFoundCard what={c.singular} href={c.path} />;

  const today = toDateInput();
  const status = invoiceStatus(invoice, data.payments, today);
  const paid = amountPaid(invoice, data.payments);
  const balance = balanceDue(invoice, data.payments);
  const party = data[c.partyKind].find((p) => p.id === invoice.party_id);
  const order = data[c.ordersKey].find((o) => o.id === invoice.order_id);
  const products = new Map(data.products.map((p) => [p.id, p]));
  const payments = data.payments.filter((p) => p.invoice_id === id).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <div className="mb-2 text-sm">
        <Link href={c.path} className="text-slate-500 hover:text-slate-800">
          ← {c.title}
        </Link>
      </div>
      <PageHeader
        title={invoice.invoice_no}
        actions={
          status !== "void" &&
          payments.length === 0 && (
            <ActionButton
              variant="danger"
              confirmText={`Void ${invoice.invoice_no}? It will no longer count as owed.`}
              action={() => voidInvoice(id)}
            >
              Void {c.singular}
            </ActionButton>
          )
        }
      />

      <Card className="mb-6 grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-5">
        <Meta label={c.party}>
          {party ? (
            <Link href={`/${c.partyKind}/edit/?id=${party.id}`} className="font-medium hover:text-indigo-600">
              {party.name}
            </Link>
          ) : (
            "—"
          )}
        </Meta>
        <Meta label="Order">
          {order ? (
            <Link href={`${c.orderPath}/view/?id=${order.id}`} className="font-medium hover:text-indigo-600">
              {order.order_no}
            </Link>
          ) : (
            "—"
          )}
        </Meta>
        <Meta label="Issued">{formatDate(invoice.issue_date)}</Meta>
        <Meta label="Due">
          <span className={status === "overdue" ? "font-medium text-red-600" : ""}>{formatDate(invoice.due_date)}</span>
        </Meta>
        <Meta label="Status">
          <Badge tone={status}>{status}</Badge>
        </Meta>
        {invoice.notes && (
          <div className="sm:col-span-2 lg:col-span-5">
            <Meta label="Notes">
              <span className="text-slate-700">{invoice.notes}</span>
            </Meta>
          </div>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Table>
            <thead>
              <tr>
                <Th>Item</Th>
                <Th align="right">Qty</Th>
                <Th align="right">Price</Th>
                <Th align="right">Amount</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {(order?.items ?? []).map((i) => {
                const p = products.get(i.product_id);
                return (
                  <tr key={i.id}>
                    <Td>{p?.name ?? "Deleted product"}</Td>
                    <Td align="right">
                      {i.quantity} <span className="text-slate-400">{p?.unit}</span>
                    </Td>
                    <Td align="right">{formatMoney(i.unit_price)}</Td>
                    <Td align="right">{formatMoney(i.line_total)}</Td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50 text-sm tabular-nums">
              {[
                ["Subtotal", invoice.subtotal],
                [`Tax (${invoice.tax_rate}%)`, invoice.tax],
                ["Total", invoice.total],
                ["Paid", -paid],
              ].map(([label, amount]) => (
                <tr key={label}>
                  <td colSpan={3} className="px-4 py-1.5 text-right text-slate-500">
                    {label}
                  </td>
                  <td className="px-4 py-1.5 text-right text-slate-900">{formatMoney(amount as number)}</td>
                </tr>
              ))}
              <tr>
                <td colSpan={3} className="px-4 py-3 text-right font-medium text-slate-700">
                  Balance due
                </td>
                <td className="px-4 py-3 text-right text-base font-semibold text-slate-900">{formatMoney(balance)}</td>
              </tr>
            </tfoot>
          </Table>

          <div>
            <h2 className="mb-3 text-base font-semibold text-slate-900">Payments</h2>
            <Table>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Method</Th>
                  <Th>Reference</Th>
                  <Th align="right">Amount</Th>
                  <Th>
                    <span className="sr-only">Actions</span>
                  </Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {payments.length === 0 && <EmptyRow colSpan={5}>No payments yet.</EmptyRow>}
                {payments.map((p) => (
                  <tr key={p.id}>
                    <Td>{formatDate(p.date)}</Td>
                    <Td className="capitalize">{p.method}</Td>
                    <Td>{p.reference ?? "—"}</Td>
                    <Td align="right" className="font-medium text-slate-900">
                      {formatMoney(p.amount)}
                    </Td>
                    <Td align="right">
                      <ActionButton variant="danger" confirmText="Delete this payment?" action={() => deletePayment(p.id)}>
                        Delete
                      </ActionButton>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>

        <div>
          {status === "void" ? (
            <Card className="p-5 text-sm text-slate-600">This {c.singular} is void and no longer counts as owed.</Card>
          ) : balance > 0 ? (
            <PaymentForm
              invoiceId={id}
              balance={balance}
              verb={kind === "receivable" ? "customer payment" : "payment to supplier"}
            />
          ) : (
            <Card className="p-5 text-sm text-emerald-700">Fully paid. Nothing outstanding.</Card>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------- Expenses ---------- */

export function ExpensesView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const rows = [...data.expenses].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const month = toDateInput().slice(0, 7);
  const thisMonth = rows.filter((e) => e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);
  const byCategory = [
    ...rows.reduce((m, e) => m.set(e.category, (m.get(e.category) ?? 0) + e.amount), new Map<string, number>()),
  ].sort((a, b) => b[1] - a[1]);

  return (
    <>
      <PageHeader
        title="Expenses"
        description={`${rows.length} expense${rows.length === 1 ? "" : "s"} · ${formatMoney(thisMonth)} this month`}
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Category</Th>
                <Th>Description</Th>
                <Th>Method</Th>
                <Th align="right">Amount</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.length === 0 && <EmptyRow colSpan={6}>No expenses yet.</EmptyRow>}
              {rows.map((e) => (
                <tr key={e.id}>
                  <Td>{formatDate(e.date)}</Td>
                  <Td>{e.category}</Td>
                  <Td className="whitespace-normal">{e.description}</Td>
                  <Td className="capitalize">{e.method}</Td>
                  <Td align="right" className="font-medium text-slate-900">
                    {formatMoney(e.amount)}
                  </Td>
                  <Td align="right">
                    <ActionButton variant="danger" confirmText="Delete this expense?" action={() => deleteExpense(e.id)}>
                      Delete
                    </ActionButton>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <div className="space-y-6">
          <ExpenseForm />
          {byCategory.length > 0 && (
            <Card className="p-5">
              <h2 className="text-base font-semibold text-slate-900">By category</h2>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {byCategory.map(([cat, amount]) => (
                  <li key={cat} className="flex justify-between py-2">
                    <span className="text-slate-600">{cat}</span>
                    <span className="font-medium text-slate-900 tabular-nums">{formatMoney(amount)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
