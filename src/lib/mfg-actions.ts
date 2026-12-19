"use client";

import { z } from "zod";
import { getState, nextId, setState } from "./store";
import type { ErpState, FormState, StockMovement, WorkOrderStatus } from "./types";
import { formValues, invalid, optionalDate, optionalText, requiredText, wholeNumber } from "./validation";

const now = () => new Date().toISOString();

const bomSchema = z.object({
  name: requiredText(120, "Name"),
  product_id: z.coerce.number({ error: "Choose the finished product" }).int().positive("Choose the finished product"),
  output_qty: wholeNumber("Output quantity", 1),
});

export async function saveBom(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = bomSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const b = parsed.data;

  const ids = formData.getAll("component_id");
  const qtys = formData.getAll("component_qty");
  const lines: { product_id: number; quantity: number }[] = [];
  for (let i = 0; i < ids.length; i++) {
    if (!ids[i]) continue;
    const product_id = Number(ids[i]);
    const quantity = Number(qtys[i]);
    if (!Number.isInteger(quantity) || quantity < 1) return { error: `Component line ${i + 1}: quantity must be a whole number of at least 1.`, values: formValues(formData) };
    if (product_id === b.product_id) return { error: "The finished product can't also be one of its own components.", values: formValues(formData) };
    const same = lines.find((l) => l.product_id === product_id);
    if (same) same.quantity += quantity;
    else lines.push({ product_id, quantity });
  }
  if (lines.length === 0) return { error: "Add at least one component.", values: formValues(formData) };

  const s = getState();
  if (![b.product_id, ...lines.map((l) => l.product_id)].every((id) => s.products.some((p) => p.id === id))) {
    return { error: "A selected product no longer exists.", values: formValues(formData) };
  }
  setState((st) => ({ ...st, boms: [...st.boms, { id: nextId(st.boms), ...b, lines, created_at: now() }] }));
  return { ok: true, href: "/manufacturing/boms" };
}

export async function deleteBom(id: number): Promise<FormState> {
  if (getState().workOrders.some((w) => w.bom_id === id)) return { error: "Can't delete: work orders use this bill of materials." };
  setState((s) => ({ ...s, boms: s.boms.filter((b) => b.id !== id) }));
  return { ok: true };
}

const woSchema = z.object({
  bom_id: z.coerce.number({ error: "Choose what to make" }).int().positive("Choose what to make"),
  batches: wholeNumber("Batches", 1),
  due_date: optionalDate,
  notes: optionalText(300),
});

export async function createWorkOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = woSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const s = getState();
  if (!s.boms.some((b) => b.id === parsed.data.bom_id)) return { error: "That bill of materials no longer exists.", values: formValues(formData) };
  const id = nextId(s.workOrders);
  setState((st) => ({
    ...st,
    workOrders: [
      ...st.workOrders,
      { id, wo_no: `WO-${String(id).padStart(5, "0")}`, ...parsed.data, status: "planned", completed_at: null, created_at: now() },
    ],
  }));
  return { ok: true, href: `/manufacturing/work-orders/view/?id=${id}` };
}

const NEXT: Record<WorkOrderStatus, WorkOrderStatus[]> = {
  planned: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

/** Component needs for a work order: product id -> quantity. */
export function componentNeeds(s: Pick<ErpState, "boms">, bomId: number, batches: number) {
  const bom = s.boms.find((b) => b.id === bomId);
  return new Map((bom?.lines ?? []).map((l) => [l.product_id, l.quantity * batches]));
}

export async function setWorkOrderStatus(id: number, next: WorkOrderStatus): Promise<FormState> {
  const s = getState();
  const wo = s.workOrders.find((w) => w.id === id);
  if (!wo) return { error: "Work order not found." };
  if (!NEXT[wo.status].includes(next)) return { error: `Can't change status from ${wo.status} to ${next}.` };
  const bom = s.boms.find((b) => b.id === wo.bom_id);

  if (next === "completed") {
    if (!bom) return { error: "Its bill of materials was deleted." };
    const needs = componentNeeds(s, bom.id, wo.batches);
    for (const [pid, qty] of needs) {
      const p = s.products.find((x) => x.id === pid);
      if (!p) return { error: "A component product no longer exists." };
      if (p.stock_qty < qty) return { error: `Not enough ${p.name}: ${p.stock_qty} in stock, ${qty} needed.` };
    }
    const made = bom.output_qty * wo.batches;
    setState((st) => {
      const delta = new Map<number, number>([[bom.product_id, made]]);
      for (const [pid, qty] of needs) delta.set(pid, (delta.get(pid) ?? 0) - qty);
      let mid = nextId(st.movements);
      const mv = (product_id: number, quantity: number, reason: StockMovement["reason"]): StockMovement => ({
        id: mid++,
        product_id,
        quantity,
        reason,
        reference: wo.wo_no,
        note: null,
        created_at: now(),
      });
      return {
        ...st,
        products: st.products.map((p) => (delta.has(p.id) ? { ...p, stock_qty: p.stock_qty + delta.get(p.id)! } : p)),
        movements: [...st.movements, ...[...needs].map(([pid, qty]) => mv(pid, -qty, "production_out")), mv(bom.product_id, made, "production_in")],
        workOrders: st.workOrders.map((w) => (w.id === id ? { ...w, status: "completed", completed_at: now() } : w)),
      };
    });
    return { ok: true };
  }

  setState((st) => ({ ...st, workOrders: st.workOrders.map((w) => (w.id === id ? { ...w, status: next } : w)) }));
  return { ok: true };
}
