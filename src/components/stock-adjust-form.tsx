"use client";

import { formKey } from "@/lib/use-form-action";
import { useActionState } from "react";
import { adjustStock } from "@/lib/actions";
import type { FormState } from "@/lib/types";
import { Field, FormError, SubmitButton, TextField, inputClass } from "./form-fields";
import { Card } from "./ui";

export function StockAdjustForm({ products }: { products: { id: number; sku: string; name: string; stock_qty: number }[] }) {
  const [state, formAction] = useActionState<FormState, FormData>(adjustStock, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-slate-900">Adjust stock</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">Use a positive number to add stock, negative to remove.</p>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        {state.ok && (
          <p role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-200 ring-inset">
            Stock updated.
          </p>
        )}
        <Field label="Product" name="product_id" error={e.product_id}>
          <select id="product_id" name="product_id" defaultValue={v.product_id ?? ""} className={inputClass} required>
            <option value="">Select product…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} ({p.stock_qty})
              </option>
            ))}
          </select>
        </Field>
        <TextField label="Quantity change" name="quantity" type="number" step={1} placeholder="e.g. 10 or -3" defaultValue={v.quantity ?? ""} error={e.quantity} />
        <TextField label="Reason" name="note" maxLength={255} placeholder="e.g. Damaged goods, stock count" defaultValue={v.note ?? ""} error={e.note} />
        <SubmitButton>Apply adjustment</SubmitButton>
      </form>
    </Card>
  );
}
