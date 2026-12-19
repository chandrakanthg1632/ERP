import type { ErpState, Expense, Invoice, InvoiceKind, Order, Payment } from "./types";

export const INVOICE_CFG = {
  receivable: {
    title: "Invoices",
    singular: "invoice",
    prefix: "INV",
    path: "/finance/invoices",
    party: "Customer",
    partyKind: "customers",
    ordersKey: "salesOrders",
    orderPath: "/sales-orders",
  },
  payable: {
    title: "Bills",
    singular: "bill",
    prefix: "BILL",
    path: "/finance/bills",
    party: "Supplier",
    partyKind: "suppliers",
    ordersKey: "purchaseOrders",
    orderPath: "/purchase-orders",
  },
} as const;

export const INVOICE_STATUSES = ["unpaid", "partial", "overdue", "paid", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const round2 = (n: number) => Math.round(n * 100) / 100;

export function amountPaid(invoice: Invoice, payments: Payment[]) {
  return round2(payments.filter((p) => p.invoice_id === invoice.id).reduce((s, p) => s + p.amount, 0));
}

export function balanceDue(invoice: Invoice, payments: Payment[]) {
  return invoice.voided ? 0 : round2(invoice.total - amountPaid(invoice, payments));
}

/** today: YYYY-MM-DD */
export function invoiceStatus(invoice: Invoice, payments: Payment[], today: string): InvoiceStatus {
  if (invoice.voided) return "void";
  const paid = amountPaid(invoice, payments);
  if (paid >= invoice.total) return "paid";
  if (invoice.due_date < today) return "overdue";
  return paid > 0 ? "partial" : "unpaid";
}

/** The live (not voided) invoice raised for an order, if any. */
export function invoiceForOrder(invoices: Invoice[], kind: InvoiceKind, orderId: number) {
  return invoices.find((i) => i.kind === kind && i.order_id === orderId && !i.voided);
}

export const invoiceNo = (kind: InvoiceKind, id: number) => `${INVOICE_CFG[kind].prefix}-${String(id).padStart(5, "0")}`;

export function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/* ---------- demo data ---------- */

const DAY = 86_400_000;
const isoDaysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);

/**
 * Builds invoices, bills, payments and expenses consistent with the given orders.
 * Used for fresh demo data and to upgrade data saved before Finance existed.
 */
export function createFinanceSeed(s: Pick<ErpState, "salesOrders" | "purchaseOrders">) {
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];

  const raise = (kind: InvoiceKind, o: Order, paidShare: number, taxRate: number) => {
    const id = invoices.length + 1;
    const subtotal = o.total;
    const tax = round2((subtotal * taxRate) / 100);
    const inv: Invoice = {
      id,
      kind,
      invoice_no: invoiceNo(kind, invoices.filter((i) => i.kind === kind).length + 1),
      party_id: o.party_id,
      order_id: o.id,
      issue_date: o.order_date,
      due_date: addDays(o.order_date, 30),
      subtotal,
      tax_rate: taxRate,
      tax,
      total: round2(subtotal + tax),
      notes: null,
      voided: false,
      created_at: o.created_at,
    };
    invoices.push(inv);
    if (paidShare > 0) {
      payments.push({
        id: payments.length + 1,
        invoice_id: id,
        date: addDays(o.order_date, 12) > isoDaysAgo(0) ? isoDaysAgo(0) : addDays(o.order_date, 12),
        amount: round2(inv.total * paidShare),
        method: "bank",
        reference: `TRX-${1000 + id}`,
        created_at: o.created_at,
      });
    }
  };

  // Customers: shipped/delivered orders are invoiced; older ones are paid, newer ones partly or not yet.
  const shares = [1, 1, 0.5, 0];
  s.salesOrders
    .filter((o) => o.status === "shipped" || o.status === "delivered")
    .sort((a, b) => a.order_date.localeCompare(b.order_date))
    .forEach((o, i) => raise("receivable", o, shares[i] ?? 0, 10));

  // Suppliers: received goods are billed and paid.
  s.purchaseOrders.filter((o) => o.status === "received").forEach((o) => raise("payable", o, 1, 0));

  const expenses: Expense[] = [
    [75, "Rent", "Warehouse rent", 300],
    [72, "Utilities", "Electricity and water", 48.5],
    [60, "Software", "Accounting and email subscriptions", 29],
    [45, "Rent", "Warehouse rent", 300],
    [41, "Transport", "Courier charges", 42.75],
    [30, "Marketing", "Online ads", 95],
    [15, "Rent", "Warehouse rent", 300],
    [12, "Utilities", "Electricity and water", 46.1],
    [4, "Office", "Printer toner and stationery", 24.2],
  ].map(([ago, category, description, amount], i) => ({
    id: i + 1,
    date: isoDaysAgo(ago as number),
    category: category as string,
    description: description as string,
    amount: amount as number,
    method: "bank" as const,
    created_at: new Date(Date.now() - (ago as number) * DAY).toISOString(),
  }));

  return { invoices, payments, expenses };
}
