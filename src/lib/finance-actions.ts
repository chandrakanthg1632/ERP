"use client";

// Client-side Finance actions: validate input and update the browser store.
import { z } from "zod";
import { INVOICE_CFG, balanceDue, invoiceForOrder, invoiceNo, round2 } from "./finance";
import { getState, nextId, setState } from "./store";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, type FormState, type Invoice, type InvoiceKind } from "./types";
import { formValues, invalid, money, optionalText, requiredText } from "./validation";

const now = () => new Date().toISOString();

const invoiceSchema = z
  .object({
    order_id: z.coerce.number({ error: "Select an order" }).int().positive("Select an order"),
    issue_date: z.iso.date("Enter a valid date"),
    due_date: z.iso.date("Enter a valid date"),
    tax_rate: z.coerce
      .number({ error: "Tax rate must be a number" })
      .min(0, "Tax rate cannot be negative")
      .max(100, "Tax rate can't exceed 100%"),
    notes: optionalText(500),
  })
  .refine((v) => v.due_date >= v.issue_date, { path: ["due_date"], message: "Due date can't be before the issue date" });

export async function createInvoice(kind: InvoiceKind, _prev: FormState, formData: FormData): Promise<FormState> {
  const cfg = INVOICE_CFG[kind];
  const parsed = invoiceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const v = parsed.data;

  const s = getState();
  const order = s[cfg.ordersKey].find((o) => o.id === v.order_id);
  if (!order) return { error: "The selected order no longer exists.", values: formValues(formData) };
  if (order.status === "cancelled")
    return { error: `${order.order_no} is cancelled and can't be billed.`, values: formValues(formData) };
  const existing = invoiceForOrder(s.invoices, kind, order.id);
  if (existing)
    return { error: `${order.order_no} already has ${cfg.singular} ${existing.invoice_no}.`, values: formValues(formData) };

  const id = nextId(s.invoices);
  const tax = round2((order.total * v.tax_rate) / 100);
  const invoice: Invoice = {
    id,
    kind,
    invoice_no: invoiceNo(kind, s.invoices.filter((i) => i.kind === kind).length + 1),
    party_id: order.party_id,
    order_id: order.id,
    issue_date: v.issue_date,
    due_date: v.due_date,
    subtotal: order.total,
    tax_rate: v.tax_rate,
    tax,
    total: round2(order.total + tax),
    notes: v.notes,
    voided: false,
    created_at: now(),
  };
  setState((st) => ({ ...st, invoices: [...st.invoices, invoice] }));
  return { ok: true, href: `${cfg.path}/view/?id=${id}` };
}

const paymentSchema = z.object({
  date: z.iso.date("Enter a valid date"),
  amount: money("Amount").refine((n) => n > 0, "Amount must be more than zero"),
  method: z.enum(PAYMENT_METHODS, { error: "Choose a payment method" }),
  reference: optionalText(80),
});

export async function recordPayment(invoiceId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = paymentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const p = parsed.data;

  const s = getState();
  const invoice = s.invoices.find((i) => i.id === invoiceId);
  if (!invoice) return { error: "Invoice not found." };
  if (invoice.voided) return { error: "This document is void; payments can't be recorded." };
  const balance = balanceDue(invoice, s.payments);
  if (round2(p.amount) > balance) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { amount: [`Only ${balance.toFixed(2)} is outstanding`] },
      values: formValues(formData),
    };
  }
  setState((st) => ({
    ...st,
    payments: [
      ...st.payments,
      { id: nextId(st.payments), invoice_id: invoiceId, ...p, amount: round2(p.amount), created_at: now() },
    ],
  }));
  return { ok: true };
}

export async function deletePayment(id: number): Promise<FormState> {
  setState((st) => ({ ...st, payments: st.payments.filter((p) => p.id !== id) }));
  return { ok: true };
}

export async function voidInvoice(id: number): Promise<FormState> {
  const s = getState();
  if (s.payments.some((p) => p.invoice_id === id)) return { error: "Remove its payments before voiding." };
  setState((st) => ({ ...st, invoices: st.invoices.map((i) => (i.id === id ? { ...i, voided: true } : i)) }));
  return { ok: true };
}

const expenseSchema = z.object({
  date: z.iso.date("Enter a valid date"),
  category: z.enum(EXPENSE_CATEGORIES, { error: "Choose a category" }),
  description: requiredText(200, "Description"),
  amount: money("Amount").refine((n) => n > 0, "Amount must be more than zero"),
  method: z.enum(PAYMENT_METHODS, { error: "Choose a payment method" }),
});

export async function addExpense(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = expenseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  setState((st) => ({
    ...st,
    expenses: [
      ...st.expenses,
      { id: nextId(st.expenses), ...parsed.data, amount: round2(parsed.data.amount), created_at: now() },
    ],
  }));
  return { ok: true };
}

export async function deleteExpense(id: number): Promise<FormState> {
  setState((st) => ({ ...st, expenses: st.expenses.filter((e) => e.id !== id) }));
  return { ok: true };
}
