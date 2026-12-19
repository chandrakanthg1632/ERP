import { createFinanceSeed } from "./finance";
import { createModuleSeed } from "./module-seed";
import type { ErpState, Order, StockMovement } from "./types";

const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Demo data used on first visit and after "Reset demo data". Stock figures are consistent with the movement log. */
export function createSeedData(): ErpState {
  const created = daysAgo(60).toISOString();

  const customers = [
    { id: 1, name: "Acme Retail Pvt Ltd", email: "orders@acmeretail.example", phone: "+1 555 0101", address: "12 Market Street, Springfield" },
    { id: 2, name: "Northwind Traders", email: "buying@northwind.example", phone: "+1 555 0102", address: "88 Harbour Road, Portsmouth" },
    { id: 3, name: "Globex Corporation", email: "procure@globex.example", phone: "+1 555 0103", address: "1 Globex Plaza, Cypress Creek" },
    { id: 4, name: "Initech Solutions", email: "admin@initech.example", phone: "+1 555 0104", address: "400 Office Park, Austin" },
  ].map((c) => ({ ...c, created_at: created }));

  const suppliers = [
    { id: 1, name: "Prime Components Co.", email: "sales@primecomponents.example", phone: "+1 555 0201", address: "5 Industrial Estate, Detroit" },
    { id: 2, name: "Bluewave Packaging", email: "hello@bluewave.example", phone: "+1 555 0202", address: "77 Dockside Ave, Seattle" },
    { id: 3, name: "Summit Office Supply", email: "orders@summitoffice.example", phone: "+1 555 0203", address: "19 Summit Way, Denver" },
  ].map((s) => ({ ...s, created_at: created }));

  const products = [
    { id: 1, sku: "CMP-1001", name: "Steel Bracket 40mm", category: "Components", unit: "pcs", cost_price: 1.2, sale_price: 2.5, stock_qty: 480, reorder_level: 100, supplier_id: 1 },
    { id: 2, sku: "CMP-1002", name: "Hex Bolt M8 (box of 100)", category: "Components", unit: "box", cost_price: 6, sale_price: 11, stock_qty: 35, reorder_level: 40, supplier_id: 1 },
    { id: 3, sku: "PKG-2001", name: "Corrugated Box Large", category: "Packaging", unit: "pcs", cost_price: 0.8, sale_price: 1.6, stock_qty: 900, reorder_level: 200, supplier_id: 2 },
    { id: 4, sku: "PKG-2002", name: "Bubble Wrap Roll 50m", category: "Packaging", unit: "roll", cost_price: 9.5, sale_price: 18, stock_qty: 12, reorder_level: 15, supplier_id: 2 },
    { id: 5, sku: "OFF-3001", name: "A4 Copy Paper (ream)", category: "Office", unit: "ream", cost_price: 3.1, sale_price: 5.75, stock_qty: 150, reorder_level: 50, supplier_id: 3 },
    { id: 6, sku: "OFF-3002", name: "Ballpoint Pens (pack)", category: "Office", unit: "pack", cost_price: 1.4, sale_price: 3.2, stock_qty: 60, reorder_level: 30, supplier_id: 3 },
    { id: 7, sku: "KIT-4001", name: "Shelf Bracket Kit", category: "Kits", unit: "kit", cost_price: 5.6, sale_price: 14, stock_qty: 8, reorder_level: 5, supplier_id: null },
  ];

  const order = (
    id: number,
    prefix: string,
    party_id: number,
    ago: number,
    status: Order["status"],
    lines: [number, number, number][],
    notes: string | null = null,
  ): Order => {
    const items = lines.map(([product_id, quantity, unit_price], i) => ({
      id: id * 100 + i,
      product_id,
      quantity,
      unit_price,
      line_total: Math.round(quantity * unit_price * 100) / 100,
    }));
    return {
      id,
      order_no: `${prefix}-${String(id).padStart(5, "0")}`,
      party_id,
      order_date: isoDate(daysAgo(ago)),
      status,
      total: items.reduce((s, i) => s + i.line_total, 0),
      notes,
      created_at: daysAgo(ago).toISOString(),
      items,
    };
  };

  const salesOrders = [
    order(1, "SO", 1, 80, "delivered", [[3, 300, 1.6], [5, 40, 5.75]]),
    order(2, "SO", 4, 45, "delivered", [[6, 20, 3.2], [5, 30, 5.75]]),
    order(3, "SO", 1, 20, "delivered", [[1, 120, 2.5], [2, 10, 11]]),
    order(4, "SO", 2, 6, "shipped", [[3, 100, 1.6], [4, 8, 18], [1, 52, 2.5]], "Deliver to rear dock"),
    order(5, "SO", 3, 1, "confirmed", [[5, 50, 5.75]]),
  ];

  const purchaseOrders = [
    order(1, "PO", 1, 35, "received", [[1, 200, 1.2], [2, 30, 6]]),
    order(2, "PO", 2, 2, "ordered", [[4, 20, 9.5]], "Urgent: bubble wrap low"),
  ];

  // Rebuild the movement log so that opening + changes = current stock.
  let mid = 1;
  const movements: StockMovement[] = [];
  const net = new Map<number, number>(); // stock change since opening
  const bump = (pid: number, qty: number) => net.set(pid, (net.get(pid) ?? 0) + qty);
  const received = purchaseOrders.filter((o) => o.status === "received");
  for (const o of salesOrders) for (const i of o.items) bump(i.product_id, -i.quantity);
  for (const o of received) for (const i of o.items) bump(i.product_id, i.quantity);
  for (const p of products) {
    movements.push({ id: mid++, product_id: p.id, quantity: p.stock_qty - (net.get(p.id) ?? 0), reason: "opening", reference: null, note: "Opening balance", created_at: daysAgo(90).toISOString() });
  }
  const events = [
    ...salesOrders.map((o) => ({ o, sign: -1, reason: "sale" as const })),
    ...received.map((o) => ({ o, sign: 1, reason: "purchase" as const })),
  ].sort((a, b) => a.o.created_at.localeCompare(b.o.created_at));
  for (const { o, sign, reason } of events)
    for (const i of o.items)
      movements.push({ id: mid++, product_id: i.product_id, quantity: sign * i.quantity, reason, reference: o.order_no, note: null, created_at: o.created_at });

  const finance = createFinanceSeed({ salesOrders, purchaseOrders });
  return {
    customers,
    suppliers,
    products,
    salesOrders,
    purchaseOrders,
    movements,
    ...finance,
    ...createModuleSeed({ products, customers }),
  };
}
