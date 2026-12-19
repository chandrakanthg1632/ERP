"use client";

import Link from "next/link";
import { useFormAction, formKey } from "@/lib/use-form-action";
import type { FormState, Product } from "@/lib/types";
import { Field, FormError, SubmitButton, TextField, inputClass } from "./form-fields";
import { Card, buttonClass } from "./ui";

export function ProductForm({
  action,
  product,
  suppliers,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  product?: Product | null;
  suppliers: { id: number; name: string }[];
}) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const val = (key: keyof Product, fallback = "") => v[key] ?? (product?.[key] != null ? String(product[key]) : fallback);

  return (
    <Card className="max-w-3xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="SKU" name="sku" required maxLength={50} defaultValue={val("sku")} error={e.sku} />
          <div className="sm:col-span-2">
            <TextField label="Name" name="name" required maxLength={150} defaultValue={val("name")} error={e.name} />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Category" name="category" maxLength={80} defaultValue={val("category")} error={e.category} />
          <TextField label="Unit" name="unit" required maxLength={20} defaultValue={val("unit", "pcs")} error={e.unit} hint="e.g. pcs, box, kg" />
          <Field label="Supplier" name="supplier_id" error={e.supplier_id}>
            <select id="supplier_id" name="supplier_id" defaultValue={val("supplier_id")} className={inputClass}>
              <option value="">— None —</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Cost price" name="cost_price" type="number" min={0} step="0.01" defaultValue={val("cost_price", "0")} error={e.cost_price} />
          <TextField label="Sale price" name="sale_price" type="number" min={0} step="0.01" defaultValue={val("sale_price", "0")} error={e.sale_price} />
          <TextField label="Reorder level" name="reorder_level" type="number" min={0} step="1" defaultValue={val("reorder_level", "0")} error={e.reorder_level} hint="Flag as low stock at or below this" />
        </div>
        {!product && (
          <div className="grid gap-5 sm:grid-cols-3">
            <TextField label="Opening stock" name="opening_stock" type="number" min={0} step="1" defaultValue={v.opening_stock ?? "0"} error={e.opening_stock} />
          </div>
        )}
        {product && (
          <p className="text-sm text-slate-500">
            Current stock: <span className="font-medium text-slate-700">{product.stock_qty} {product.unit}</span>. Change stock from{" "}
            <Link href="/inventory" className="text-indigo-600 hover:underline">Inventory</Link> or through orders.
          </p>
        )}
        <div className="flex gap-2 pt-2">
          <SubmitButton>{product ? "Save changes" : "Create product"}</SubmitButton>
          <Link href="/products" className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}
