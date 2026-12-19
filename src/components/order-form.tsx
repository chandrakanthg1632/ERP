"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { formatMoney } from "@/lib/format";
import type { FormState, OrderKind, Product } from "@/lib/types";
import { Field, FormError, SubmitButton, inputClass } from "./form-fields";
import { Card, buttonClass } from "./ui";

type ProductOption = Pick<Product, "id" | "sku" | "name" | "unit" | "cost_price" | "sale_price" | "stock_qty">;
type Line = { key: number; productId: string; quantity: string; unitPrice: string };

let nextKey = 1;
const blankLine = (): Line => ({ key: nextKey++, productId: "", quantity: "1", unitPrice: "" });

export function OrderForm({
  kind,
  action,
  parties,
  products,
  today,
  cancelHref,
}: {
  kind: OrderKind;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  parties: { id: number; name: string }[];
  products: ProductOption[];
  today: string;
  cancelHref: string;
}) {
  const [state, formAction] = useFormAction(action);
  const [partyId, setPartyId] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>(() => [blankLine()]);

  const byId = new Map(products.map((p) => [String(p.id), p]));
  const partyLabel = kind === "sales" ? "Customer" : "Supplier";
  const e = state.fieldErrors ?? {};

  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);

  return (
    <form key={formKey(state)} action={formAction} className="space-y-6" noValidate>
      <FormError message={state.error} />

      <Card className="grid gap-5 p-6 sm:grid-cols-3">
        <Field label={partyLabel} name="party_id" error={e.party_id}>
          <select
            id="party_id"
            name="party_id"
            required
            value={partyId}
            onChange={(ev) => setPartyId(ev.target.value)}
            className={inputClass}
            aria-invalid={e.party_id ? true : undefined}
          >
            <option value="">Select {partyLabel.toLowerCase()}…</option>
            {parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Order date" name="order_date" error={e.order_date}>
          <input
            id="order_date"
            name="order_date"
            type="date"
            required
            value={orderDate}
            onChange={(ev) => setOrderDate(ev.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Notes" name="notes" error={e.notes}>
          <input
            id="notes"
            name="notes"
            maxLength={500}
            value={notes}
            onChange={(ev) => setNotes(ev.target.value)}
            className={inputClass}
            placeholder="Optional"
          />
        </Field>
      </Card>

      <Card className="overflow-x-auto">
        <table className="block min-w-full text-sm sm:table">
          <thead className="hidden bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase sm:table-header-group">
            <tr>
              <th className="px-4 py-3 text-left">Product</th>
              <th className="w-28 px-4 py-3 text-right">Qty</th>
              <th className="w-36 px-4 py-3 text-right">{kind === "sales" ? "Unit price" : "Unit cost"}</th>
              <th className="w-32 px-4 py-3 text-right">Line total</th>
              <th className="w-12 px-2 py-3"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-slate-100 sm:table-row-group">
            {lines.map((line, i) => {
              const product = byId.get(line.productId);
              const lineTotal = (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0);
              const overStock = kind === "sales" && product && Number(line.quantity) > product.stock_qty;
              return (
                <tr key={line.key} className="grid grid-cols-[1fr_1fr_auto] gap-x-3 gap-y-2 p-4 align-top sm:table-row sm:p-0">
                  <td className="col-span-3 block sm:table-cell sm:min-w-64 sm:px-4 sm:py-3">
                    <select
                      name="product_id"
                      aria-label={`Product, line ${i + 1}`}
                      value={line.productId}
                      onChange={(ev) => {
                        const p = byId.get(ev.target.value);
                        update(line.key, {
                          productId: ev.target.value,
                          unitPrice: p ? String(kind === "sales" ? p.sale_price : p.cost_price) : "",
                        });
                      }}
                      className={inputClass}
                    >
                      <option value="">Select product…</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.name}
                        </option>
                      ))}
                    </select>
                    {product && (
                      <p className={`mt-1 text-xs ${overStock ? "text-red-600" : "text-slate-400"}`}>
                        {product.stock_qty} {product.unit} in stock
                      </p>
                    )}
                  </td>
                  <td className="block sm:table-cell sm:px-4 sm:py-3">
                    <span className="mb-1 block text-xs font-medium text-slate-500 sm:hidden">Qty</span>
                    <input
                      name="quantity"
                      type="number"
                      min={1}
                      step={1}
                      aria-label={`Quantity, line ${i + 1}`}
                      value={line.quantity}
                      onChange={(ev) => update(line.key, { quantity: ev.target.value })}
                      className={`${inputClass} text-right`}
                    />
                  </td>
                  <td className="block sm:table-cell sm:px-4 sm:py-3">
                    <span className="mb-1 block text-xs font-medium text-slate-500 sm:hidden">{kind === "sales" ? "Unit price" : "Unit cost"}</span>
                    <input
                      name="unit_price"
                      type="number"
                      min={0}
                      step="0.01"
                      aria-label={`Unit price, line ${i + 1}`}
                      value={line.unitPrice}
                      onChange={(ev) => update(line.key, { unitPrice: ev.target.value })}
                      className={`${inputClass} text-right`}
                    />
                  </td>
                  <td className="order-last col-span-3 block text-right font-medium text-slate-900 tabular-nums sm:order-none sm:table-cell sm:px-4 sm:py-3 sm:pt-5">
                    <span className="mr-2 text-xs font-normal text-slate-500 sm:hidden">Line total</span>
                    {formatMoney(lineTotal)}
                  </td>
                  <td className="block self-end pb-1.5 text-center sm:table-cell sm:px-2 sm:py-3 sm:pt-4">
                    <button
                      type="button"
                      onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== line.key) : [blankLine()]))}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                      aria-label={`Remove line ${i + 1}`}
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden="true">
                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="block border-t border-slate-200 sm:table-footer-group">
            <tr className="flex flex-wrap items-center justify-between gap-3 p-4 sm:table-row sm:p-0">
              <td className="block sm:table-cell sm:px-4 sm:py-3" colSpan={2}>
                <button type="button" onClick={() => setLines((ls) => [...ls, blankLine()])} className={buttonClass("secondary")}>
                  + Add line
                </button>
              </td>
              <td className="ml-auto block text-right font-medium text-slate-500 sm:table-cell sm:px-4 sm:py-3">Total</td>
              <td className="block text-right text-base font-semibold text-slate-900 tabular-nums sm:table-cell sm:px-4 sm:py-3">{formatMoney(total)}</td>
              <td className="hidden sm:table-cell" />
            </tr>
          </tfoot>
        </table>
      </Card>

      <div className="flex gap-2">
        <SubmitButton pendingText="Creating…">Create {kind === "sales" ? "sales" : "purchase"} order</SubmitButton>
        <Link href={cancelHref} className={buttonClass("secondary")}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
