"use client";

// Client-side "actions": validate form input and update the browser store.
// Signatures match useActionState: (prevState, formData) => Promise<FormState>.
import { z } from "zod";
import { getState, nextId, setState } from "./store";
import type {
  ErpState,
  FormState,
  Order,
  OrderKind,
  PartyKind,
  PurchaseStatus,
  SalesStatus,
  StockMovement,
} from "./types";
import {
  formValues,
  invalid,
  money,
  optionalEmail,
  optionalText,
  positiveId,
  requiredText,
  wholeNumber,
} from "./validation";

const now = () => new Date().toISOString();
const round2 = (n: number) => Math.round(n * 100) / 100;

function movement(s: ErpState, m: Omit<StockMovement, "id" | "created_at">, offset = 0): StockMovement {
  return { id: nextId(s.movements) + offset, created_at: now(), ...m };
}

// ---------- Customers & suppliers ----------

const partySchema = z.object({
  name: requiredText(150, "Name"),
  email: optionalEmail,
  phone: optionalText(40),
  address: optionalText(255),
});

export async function saveParty(kind: PartyKind, id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = partySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const data = parsed.data;

  setState((s) => {
    const rows = s[kind];
    return {
      ...s,
      [kind]: id
        ? rows.map((r) => (r.id === id ? { ...r, ...data } : r))
        : [...rows, { id: nextId(rows), ...data, created_at: now() }],
    };
  });
  return { ok: true, href: `/${kind}` };
}

export async function deleteParty(kind: PartyKind, id: number): Promise<FormState> {
  const s = getState();
  const orders = kind === "customers" ? s.salesOrders : s.purchaseOrders;
  if (orders.some((o) => o.party_id === id)) {
    return { error: "Can't delete: this record has orders linked to it." };
  }
  setState((st) => ({
    ...st,
    [kind]: st[kind].filter((r) => r.id !== id),
    // A deleted supplier is simply unlinked from its products.
    products: kind === "suppliers" ? st.products.map((p) => (p.supplier_id === id ? { ...p, supplier_id: null } : p)) : st.products,
  }));
  return { ok: true };
}

// ---------- Products ----------

const productSchema = z.object({
  sku: requiredText(50, "SKU").transform((v) => v.toUpperCase()),
  name: requiredText(150, "Name"),
  category: optionalText(80),
  unit: requiredText(20, "Unit"),
  cost_price: money("Cost price"),
  sale_price: money("Sale price"),
  reorder_level: wholeNumber("Reorder level"),
  supplier_id: z
    .string()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().positive().nullable()),
});

const openingStockSchema = z.object({ opening_stock: wholeNumber("Opening stock") });

export async function saveProduct(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData);
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return invalid(parsed.error, formData);
  const p = parsed.data;

  if (getState().products.some((x) => x.sku === p.sku && x.id !== id)) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: { sku: [`SKU "${p.sku}" is already in use`] },
      values: formValues(formData),
    };
  }

  if (id) {
    setState((s) => ({ ...s, products: s.products.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  } else {
    const opening = openingStockSchema.safeParse(raw);
    if (!opening.success) return invalid(opening.error, formData);
    const qty = opening.data.opening_stock;
    setState((s) => {
      const newId = nextId(s.products);
      return {
        ...s,
        products: [...s.products, { id: newId, ...p, stock_qty: qty }],
        movements:
          qty > 0
            ? [...s.movements, movement(s, { product_id: newId, quantity: qty, reason: "opening", reference: null, note: "Opening balance" })]
            : s.movements,
      };
    });
  }
  return { ok: true, href: "/products" };
}

export async function deleteProduct(id: number): Promise<FormState> {
  const s = getState();
  const used = [...s.salesOrders, ...s.purchaseOrders].some((o) => o.items.some((i) => i.product_id === id));
  if (used) return { error: "Can't delete: this product appears on orders." };
  setState((st) => ({
    ...st,
    products: st.products.filter((p) => p.id !== id),
    movements: st.movements.filter((m) => m.product_id !== id),
  }));
  return { ok: true };
}

const adjustmentSchema = z.object({
  product_id: positiveId,
  quantity: z.coerce
    .number({ error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .refine((v) => v !== 0, "Quantity can't be zero"),
  note: requiredText(255, "Reason"),
});

export async function adjustStock(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = adjustmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const { product_id, quantity, note } = parsed.data;

  const product = getState().products.find((p) => p.id === product_id);
  if (!product) return { error: "Product not found.", values: formValues(formData) };
  if (product.stock_qty + quantity < 0) {
    return { error: `${product.name} only has ${product.stock_qty} in stock.`, values: formValues(formData) };
  }
  setState((s) => ({
    ...s,
    products: s.products.map((p) => (p.id === product_id ? { ...p, stock_qty: p.stock_qty + quantity } : p)),
    movements: [...s.movements, movement(s, { product_id, quantity, reason: "adjustment", reference: null, note })],
  }));
  return { ok: true };
}

// ---------- Orders ----------

const ORDER_CFG = {
  sales: { key: "salesOrders", parties: "customers", prefix: "SO", path: "/sales-orders" },
  purchase: { key: "purchaseOrders", parties: "suppliers", prefix: "PO", path: "/purchase-orders" },
} as const;

const headerSchema = z.object({
  party_id: z.coerce.number({ error: "Select a party" }).int().positive("Select a party"),
  order_date: z.iso.date("Enter a valid date"),
  notes: optionalText(500),
});

const lineSchema = z.object({
  product_id: positiveId,
  quantity: z.coerce.number().int("Quantity must be a whole number").positive("Quantity must be at least 1"),
  unit_price: z.coerce.number().min(0, "Price cannot be negative"),
});

export async function createOrder(kind: OrderKind, _prev: FormState, formData: FormData): Promise<FormState> {
  const cfg = ORDER_CFG[kind];
  const header = headerSchema.safeParse({
    party_id: formData.get("party_id"),
    order_date: formData.get("order_date"),
    notes: formData.get("notes") ?? "",
  });
  if (!header.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(header.error).fieldErrors };
  }

  const productIds = formData.getAll("product_id");
  const quantities = formData.getAll("quantity");
  const prices = formData.getAll("unit_price");
  const lines: z.infer<typeof lineSchema>[] = [];
  for (let i = 0; i < productIds.length; i++) {
    if (!productIds[i]) continue; // blank row
    const line = lineSchema.safeParse({ product_id: productIds[i], quantity: quantities[i], unit_price: prices[i] });
    if (!line.success) return { error: `Line ${i + 1}: ${line.error.issues[0].message}` };
    lines.push(line.data);
  }
  if (lines.length === 0) return { error: "Add at least one product line." };

  const s = getState();
  const { party_id, order_date, notes } = header.data;
  if (!s[cfg.parties].some((p) => p.id === party_id)) {
    return { error: `Selected ${kind === "sales" ? "customer" : "supplier"} no longer exists.` };
  }
  const products = new Map(s.products.map((p) => [p.id, p]));
  if (lines.some((l) => !products.has(l.product_id))) return { error: "A selected product no longer exists." };

  if (kind === "sales") {
    // Check stock across all lines (the same product may appear twice).
    const needed = new Map<number, number>();
    for (const l of lines) needed.set(l.product_id, (needed.get(l.product_id) ?? 0) + l.quantity);
    for (const [pid, qty] of needed) {
      const p = products.get(pid)!;
      if (p.stock_qty < qty) return { error: `Not enough stock for ${p.name}: ${p.stock_qty} available, ${qty} ordered.` };
    }
  }

  const orderId = nextId(s[cfg.key]);
  const orderNo = `${cfg.prefix}-${String(orderId).padStart(5, "0")}`;
  const items = lines.map((l, i) => ({ id: orderId * 100 + i, ...l, line_total: round2(l.quantity * l.unit_price) }));
  const order: Order = {
    id: orderId,
    order_no: orderNo,
    party_id,
    order_date,
    status: kind === "sales" ? "confirmed" : "ordered",
    total: round2(items.reduce((sum, i) => sum + i.line_total, 0)),
    notes,
    created_at: now(),
    items,
  };

  setState((st) => {
    let next: ErpState = { ...st, [cfg.key]: [...st[cfg.key], order] };
    // Sales reduce stock immediately; purchases add stock when received.
    if (kind === "sales") next = applyStock(next, items, -1, "sale", orderNo);
    return next;
  });
  return { ok: true, href: `${cfg.path}/view/?id=${orderId}` };
}

function applyStock(
  s: ErpState,
  items: { product_id: number; quantity: number }[],
  sign: 1 | -1,
  reason: StockMovement["reason"],
  reference: string,
): ErpState {
  const delta = new Map<number, number>();
  for (const i of items) delta.set(i.product_id, (delta.get(i.product_id) ?? 0) + sign * i.quantity);
  return {
    ...s,
    products: s.products.map((p) => (delta.has(p.id) ? { ...p, stock_qty: p.stock_qty + delta.get(p.id)! } : p)),
    movements: [
      ...s.movements,
      ...items.map((i, n) => movement(s, { product_id: i.product_id, quantity: sign * i.quantity, reason, reference, note: null }, n)),
    ],
  };
}

const SALES_TRANSITIONS: Record<SalesStatus, SalesStatus[]> = {
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

const PURCHASE_TRANSITIONS: Record<PurchaseStatus, PurchaseStatus[]> = {
  ordered: ["received", "cancelled"],
  received: [],
  cancelled: [],
};

export async function updateOrderStatus(kind: OrderKind, id: number, next: Order["status"]): Promise<FormState> {
  const cfg = ORDER_CFG[kind];
  const order = getState()[cfg.key].find((o) => o.id === id);
  if (!order) return { error: "Order not found." };

  const allowed: string[] =
    kind === "sales" ? SALES_TRANSITIONS[order.status as SalesStatus] : PURCHASE_TRANSITIONS[order.status as PurchaseStatus];
  if (!allowed.includes(next)) return { error: `Can't change status from ${order.status} to ${next}.` };

  setState((s) => {
    let st: ErpState = { ...s, [cfg.key]: s[cfg.key].map((o) => (o.id === id ? { ...o, status: next } : o)) };
    if (kind === "sales" && next === "cancelled") st = applyStock(st, order.items, 1, "sale_cancel", order.order_no);
    if (kind === "purchase" && next === "received") st = applyStock(st, order.items, 1, "purchase", order.order_no);
    return st;
  });
  return { ok: true };
}
