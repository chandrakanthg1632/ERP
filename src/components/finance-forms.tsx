"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { addExpense, recordPayment } from "@/lib/finance-actions";
import { addDays } from "@/lib/finance";
import { formatMoney, toDateInput } from "@/lib/format";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, type FormState, type Order } from "@/lib/types";
import { Field, FormError, SubmitButton, TextField, inputClass } from "./form-fields";
import { Card, buttonClass } from "./ui";

function Saved({ show, children }: { show?: boolean; children: React.ReactNode }) {
  if (!show) return null;
  return (
    <p role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-200 ring-inset">
      {children}
    </p>
  );
}

function MethodSelect({ value, error }: { value?: string; error?: string[] }) {
  return (
    <Field label="Method" name="method" error={error}>
      <select id="method" name="method" defaultValue={value ?? "bank"} className={`${inputClass} capitalize`}>
        {PAYMENT_METHODS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function InvoiceForm({
  action,
  orders,
  partyName,
  partyLabel,
  defaultOrderId,
  defaultTaxRate,
  paymentTermsDays,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  orders: Order[];
  partyName: Map<number, string>;
  partyLabel: string;
  defaultOrderId?: number;
  defaultTaxRate: number;
  paymentTermsDays: number;
  cancelHref: string;
}) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const today = toDateInput();
  const [orderId, setOrderId] = useState(v.order_id ?? (defaultOrderId ? String(defaultOrderId) : ""));
  const [taxRate, setTaxRate] = useState(v.tax_rate ?? String(defaultTaxRate));
  const order = orders.find((o) => String(o.id) === orderId);
  const rate = Number(taxRate) || 0;
  const subtotal = order?.total ?? 0;
  const tax = Math.round(subtotal * rate) / 100;

  return (
    <Card className="max-w-2xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <Field label="Order" name="order_id" error={e.order_id}>
          <select
            id="order_id"
            name="order_id"
            value={orderId}
            onChange={(ev) => setOrderId(ev.target.value)}
            className={inputClass}
          >
            <option value="">Select an order…</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.order_no} — {partyName.get(o.party_id) ?? "Unknown"} — {formatMoney(o.total)}
              </option>
            ))}
          </select>
        </Field>
        {order && (
          <p className="-mt-2 text-sm text-slate-500">
            {partyLabel}: <span className="font-medium text-slate-700">{partyName.get(order.party_id)}</span> ·{" "}
            {order.items.length} line
            {order.items.length === 1 ? "" : "s"} · status {order.status}
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Issue date" name="issue_date" type="date" defaultValue={v.issue_date ?? today} error={e.issue_date} />
          <TextField
            label="Due date"
            name="due_date"
            type="date"
            defaultValue={v.due_date ?? addDays(today, paymentTermsDays)}
            error={e.due_date}
            hint={`Default: ${paymentTermsDays} days`}
          />
          <TextField
            label="Tax rate (%)"
            name="tax_rate"
            type="number"
            min={0}
            max={100}
            step="0.01"
            value={taxRate}
            onChange={(ev) => setTaxRate(ev.target.value)}
            error={e.tax_rate}
          />
        </div>
        <TextField
          label="Notes"
          name="notes"
          maxLength={500}
          defaultValue={v.notes ?? ""}
          error={e.notes}
          placeholder="Optional, e.g. payment terms"
        />

        <dl className="space-y-1 rounded-lg bg-slate-50 p-4 text-sm tabular-nums">
          <div className="flex justify-between text-slate-600">
            <dt>Subtotal</dt>
            <dd>{formatMoney(subtotal)}</dd>
          </div>
          <div className="flex justify-between text-slate-600">
            <dt>Tax ({rate}%)</dt>
            <dd>{formatMoney(tax)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-semibold text-slate-900">
            <dt>Total</dt>
            <dd>{formatMoney(subtotal + tax)}</dd>
          </div>
        </dl>

        <div className="flex gap-2 pt-2">
          <SubmitButton>Create</SubmitButton>
          <Link href={cancelHref} className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}

export function PaymentForm({ invoiceId, balance, verb }: { invoiceId: number; balance: number; verb: string }) {
  const [state, formAction] = useActionState<FormState, FormData>(recordPayment.bind(null, invoiceId), {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-slate-900">Record {verb}</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">Outstanding: {formatMoney(balance)}</p>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <Saved show={state.ok}>Payment recorded.</Saved>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Date" name="date" type="date" defaultValue={v.date ?? toDateInput()} error={e.date} />
          <TextField
            label="Amount"
            name="amount"
            type="number"
            min={0}
            step="0.01"
            defaultValue={v.amount ?? balance.toFixed(2)}
            error={e.amount}
            key={balance}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <MethodSelect value={v.method} error={e.method} />
          <TextField
            label="Reference"
            name="reference"
            maxLength={80}
            placeholder="Optional"
            defaultValue={v.reference ?? ""}
            error={e.reference}
          />
        </div>
        <SubmitButton>Save payment</SubmitButton>
      </form>
    </Card>
  );
}

export function ExpenseForm() {
  const [state, formAction] = useActionState<FormState, FormData>(addExpense, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-slate-900">Add expense</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">Running costs that aren&apos;t supplier bills, like rent or utilities.</p>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <Saved show={state.ok}>Expense added.</Saved>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Date" name="date" type="date" defaultValue={v.date ?? toDateInput()} error={e.date} />
          <Field label="Category" name="category" error={e.category}>
            <select id="category" name="category" defaultValue={v.category ?? ""} className={inputClass}>
              <option value="">Select…</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <TextField
          label="Description"
          name="description"
          maxLength={200}
          defaultValue={v.description ?? ""}
          error={e.description}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Amount"
            name="amount"
            type="number"
            min={0}
            step="0.01"
            defaultValue={v.amount ?? ""}
            error={e.amount}
          />
          <MethodSelect value={v.method} error={e.method} />
        </div>
        <SubmitButton>Add expense</SubmitButton>
      </form>
    </Card>
  );
}
