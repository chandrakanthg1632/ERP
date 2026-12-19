"use client";

import { z } from "zod";
import { getState, nextId, setState } from "./store";
import type { ErpState, FormState } from "./types";
import { formValues, invalid, optionalText, requiredText, wholeNumber } from "./validation";

/**
 * Quantity of a product at a location. Non-main locations store their own figure; the main location
 * holds whatever part of the product's total stock isn't assigned anywhere else.
 */
export function stockAt(s: Pick<ErpState, "products" | "locations" | "locationStock">, productId: number, locationId: number) {
  const loc = s.locations.find((l) => l.id === locationId);
  if (!loc) return 0;
  if (!loc.is_main) return s.locationStock.find((x) => x.location_id === locationId && x.product_id === productId)?.quantity ?? 0;
  const total = s.products.find((p) => p.id === productId)?.stock_qty ?? 0;
  const elsewhere = s.locationStock.filter((x) => x.product_id === productId).reduce((t, x) => t + x.quantity, 0);
  return total - elsewhere;
}

const locationSchema = z.object({
  code: requiredText(12, "Code")
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z0-9-]+$/.test(v), "Use letters, numbers and dashes only"),
  name: requiredText(80, "Name"),
  address: optionalText(200),
});

export async function saveLocation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = locationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const l = parsed.data;
  if (getState().locations.some((x) => x.code === l.code)) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { code: [`Code ${l.code} is already used`] }, values: formValues(formData) };
  }
  setState((s) => ({ ...s, locations: [...s.locations, { id: nextId(s.locations), ...l, is_main: false }] }));
  return { ok: true };
}

export async function deleteLocation(id: number): Promise<FormState> {
  const s = getState();
  const loc = s.locations.find((l) => l.id === id);
  if (!loc) return { error: "Location not found." };
  if (loc.is_main) return { error: "The main warehouse can't be deleted." };
  if (s.locationStock.some((x) => x.location_id === id && x.quantity > 0)) return { error: "Move its stock out before deleting it." };
  setState((st) => ({ ...st, locations: st.locations.filter((l) => l.id !== id), locationStock: st.locationStock.filter((x) => x.location_id !== id) }));
  return { ok: true };
}

const transferSchema = z
  .object({
    product_id: z.coerce.number({ error: "Choose a product" }).int().positive("Choose a product"),
    from_id: z.coerce.number({ error: "Choose where from" }).int().positive("Choose where from"),
    to_id: z.coerce.number({ error: "Choose where to" }).int().positive("Choose where to"),
    quantity: wholeNumber("Quantity", 1),
    note: optionalText(200),
  })
  .refine((v) => v.from_id !== v.to_id, { path: ["to_id"], message: "Pick a different location" });

export async function transferStock(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = transferSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const t = parsed.data;
  const s = getState();
  const from = s.locations.find((l) => l.id === t.from_id);
  const to = s.locations.find((l) => l.id === t.to_id);
  const product = s.products.find((p) => p.id === t.product_id);
  if (!from || !to || !product) return { error: "Product or location no longer exists.", values: formValues(formData) };
  const available = stockAt(s, t.product_id, t.from_id);
  if (t.quantity > available) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { quantity: [`Only ${Math.max(available, 0)} ${product.unit} at ${from.name}`] },
      values: formValues(formData),
    };
  }

  setState((st) => {
    let rows = st.locationStock;
    const bump = (locationId: number, delta: number) => {
      if (st.locations.find((l) => l.id === locationId)?.is_main) return; // main is derived
      const existing = rows.find((x) => x.location_id === locationId && x.product_id === t.product_id);
      rows = existing
        ? rows.map((x) => (x === existing ? { ...x, quantity: x.quantity + delta } : x))
        : [...rows, { location_id: locationId, product_id: t.product_id, quantity: delta }];
    };
    bump(t.from_id, -t.quantity);
    bump(t.to_id, t.quantity);
    return {
      ...st,
      locationStock: rows.filter((x) => x.quantity !== 0),
      transfers: [...st.transfers, { id: nextId(st.transfers), ...t, created_at: new Date().toISOString() }],
    };
  });
  return { ok: true };
}
