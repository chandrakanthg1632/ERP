"use client";

import Link from "next/link";
import { createOrder, updateOrderStatus } from "@/lib/actions";
import { INVOICE_CFG, invoiceForOrder, invoiceStatus } from "@/lib/finance";
import { formatDate, formatDateTime, formatMoney, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { PURCHASE_STATUSES, SALES_STATUSES, type Order, type OrderKind } from "@/lib/types";
import { ActionButton } from "../action-button";
import { OrderForm } from "../order-form";
import { Badge, Card, EmptyRow, LinkButton, NotFoundCard, PageHeader, Table, TableSkeleton, Td, Th } from "../ui";

type StatusAction = { to: Order["status"]; label: string; variant: "primary" | "danger"; confirm?: string };

const CANCEL_SALE: StatusAction = {
  to: "cancelled",
  label: "Cancel order",
  variant: "danger",
  confirm: "Cancel this order? Its items go back into stock.",
};

const CFG = {
  sales: {
    title: "Sales orders",
    singular: "sales order",
    path: "/sales-orders",
    party: "Customer",
    partyKind: "customers",
    ordersKey: "salesOrders",
    statuses: SALES_STATUSES as readonly string[],
    actions: {
      confirmed: [{ to: "shipped", label: "Mark shipped", variant: "primary" }, CANCEL_SALE],
      shipped: [{ to: "delivered", label: "Mark delivered", variant: "primary" }, CANCEL_SALE],
    } as Record<string, StatusAction[]>,
  },
  purchase: {
    title: "Purchase orders",
    singular: "purchase order",
    path: "/purchase-orders",
    party: "Supplier",
    partyKind: "suppliers",
    ordersKey: "purchaseOrders",
    statuses: PURCHASE_STATUSES as readonly string[],
    actions: {
      ordered: [
        { to: "received", label: "Receive goods", variant: "primary", confirm: "Mark as received? Item quantities will be added to stock." },
        { to: "cancelled", label: "Cancel order", variant: "danger", confirm: "Cancel this purchase order?" },
      ],
    } as Record<string, StatusAction[]>,
  },
} as const;

export function OrderListView({ kind, status: requested }: { kind: OrderKind; status?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const c = CFG[kind];
  const status = requested && c.statuses.includes(requested) ? requested : undefined;
  const partyName = new Map(data[c.partyKind].map((p) => [p.id, p.name]));
  const orders = data[c.ordersKey]
    .filter((o) => !status || o.status === status)
    .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.id - a.id);
  const total = orders.reduce((sum, o) => sum + (o.status === "cancelled" ? 0 : o.total), 0);

  return (
    <>
      <PageHeader
        title={c.title}
        description={`${orders.length} order${orders.length === 1 ? "" : "s"} · ${formatMoney(total)} excluding cancelled`}
        actions={<LinkButton href={`${c.path}/new`}>New {c.singular}</LinkButton>}
      />
      <nav aria-label="Filter by status" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...c.statuses].map((s) => {
          const active = s === status;
          return (
            <Link
              key={s ?? "all"}
              href={s ? `${c.path}/?status=${s}` : c.path}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-sm capitalize ring-1 ring-inset transition ${
                active ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50"
              }`}
            >
              {s ?? "All"}
            </Link>
          );
        })}
      </nav>
      <Table>
        <thead>
          <tr>
            <Th>Order</Th>
            <Th>{c.party}</Th>
            <Th>Date</Th>
            <Th>Status</Th>
            <Th align="right">Lines</Th>
            <Th align="right">Total</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {orders.length === 0 && (
            <EmptyRow colSpan={6}>{status ? `No ${status} orders.` : `No ${c.title.toLowerCase()} yet.`}</EmptyRow>
          )}
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`${c.path}/view/?id=${o.id}`} className="font-medium text-indigo-600 hover:underline">
                  {o.order_no}
                </Link>
              </Td>
              <Td>{partyName.get(o.party_id) ?? "—"}</Td>
              <Td>{formatDate(o.order_date)}</Td>
              <Td>
                <Badge tone={o.status}>{o.status}</Badge>
              </Td>
              <Td align="right">{o.items.length}</Td>
              <Td align="right" className="font-medium text-slate-900">
                {formatMoney(o.total)}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

export function NewOrderView({ kind }: { kind: OrderKind }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const c = CFG[kind];
  const parties = [...data[c.partyKind]].sort((a, b) => a.name.localeCompare(b.name));
  const products = [...data.products].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title={`New ${c.singular}`}
        description={
          kind === "sales"
            ? "Stock is reserved as soon as the order is created."
            : "Stock is added when you mark the order as received."
        }
      />
      {parties.length === 0 || products.length === 0 ? (
        <Card className="p-6 text-sm text-slate-600">
          You need at least one {c.party.toLowerCase()} and one product first.{" "}
          <Link href={`/${c.partyKind}/new`} className="text-indigo-600 hover:underline">
            Add a {c.party.toLowerCase()}
          </Link>{" "}
          ·{" "}
          <Link href="/products/new" className="text-indigo-600 hover:underline">
            Add a product
          </Link>
        </Card>
      ) : (
        <OrderForm
          kind={kind}
          action={createOrder.bind(null, kind)}
          parties={parties}
          products={products}
          today={toDateInput()}
          cancelHref={c.path}
        />
      )}
    </>
  );
}

export function OrderDetailView({ kind, id }: { kind: OrderKind; id: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const c = CFG[kind];
  const order = data[c.ordersKey].find((o) => o.id === id);
  if (!order) return <NotFoundCard what={c.singular} href={c.path} />;
  const party = data[c.partyKind].find((p) => p.id === order.party_id);
  const products = new Map(data.products.map((p) => [p.id, p]));
  const actions = c.actions[order.status] ?? [];
  const invoiceKind = kind === "sales" ? "receivable" : "payable";
  const ic = INVOICE_CFG[invoiceKind];
  const invoice = invoiceForOrder(data.invoices, invoiceKind, order.id);

  return (
    <>
      <div className="mb-2 text-sm">
        <Link href={c.path} className="text-slate-500 hover:text-slate-800">
          ← {c.title}
        </Link>
      </div>
      <PageHeader
        title={order.order_no}
        actions={actions.map((a) => (
          <ActionButton key={a.to} variant={a.variant} confirmText={a.confirm} action={() => updateOrderStatus(kind, order.id, a.to)}>
            {a.label}
          </ActionButton>
        ))}
      />

      <Card className="mb-6 grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase">{c.party}</p>
          {party ? (
            <Link href={`/${c.partyKind}/edit/?id=${party.id}`} className="mt-1 block font-medium text-slate-900 hover:text-indigo-600">
              {party.name}
            </Link>
          ) : (
            <p className="mt-1 text-slate-400">—</p>
          )}
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase">Order date</p>
          <p className="mt-1 text-slate-900">{formatDate(order.order_date)}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase">Status</p>
          <p className="mt-1">
            <Badge tone={order.status}>{order.status}</Badge>
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase">Created</p>
          <p className="mt-1 text-slate-900">{formatDateTime(order.created_at)}</p>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <p className="text-xs font-medium text-slate-500 uppercase">{ic.singular}</p>
          <div className="mt-1 text-sm">
            {invoice ? (
              <Link href={`${ic.path}/view/?id=${invoice.id}`} className="inline-flex items-center gap-2 font-medium text-indigo-600 hover:underline">
                {invoice.invoice_no}
                <Badge tone={invoiceStatus(invoice, data.payments, toDateInput())}>{invoiceStatus(invoice, data.payments, toDateInput())}</Badge>
              </Link>
            ) : order.status === "cancelled" ? (
              <span className="text-slate-400">Not billable (cancelled)</span>
            ) : (
              <LinkButton href={`${ic.path}/new/?order=${order.id}`} variant="secondary" className="px-2.5 py-1.5 text-xs">
                Create {ic.singular}
              </LinkButton>
            )}
          </div>
        </div>
        {order.notes && (
          <div className="sm:col-span-2 lg:col-span-4">
            <p className="text-xs font-medium text-slate-500 uppercase">Notes</p>
            <p className="mt-1 text-slate-700">{order.notes}</p>
          </div>
        )}
      </Card>

      <Table>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th align="right">Qty</Th>
            <Th align="right">{kind === "sales" ? "Unit price" : "Unit cost"}</Th>
            <Th align="right">Line total</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {order.items.map((i) => {
            const p = products.get(i.product_id);
            return (
              <tr key={i.id}>
                <Td>
                  <Link href={`/products/view/?id=${i.product_id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                    {p?.name ?? "Deleted product"}
                  </Link>
                  {p && <span className="ml-2 font-mono text-xs text-slate-400">{p.sku}</span>}
                </Td>
                <Td align="right">
                  {i.quantity} <span className="text-slate-400">{p?.unit}</span>
                </Td>
                <Td align="right">{formatMoney(i.unit_price)}</Td>
                <Td align="right">{formatMoney(i.line_total)}</Td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="border-t border-slate-200 bg-slate-50">
          <tr>
            <td colSpan={3} className="px-4 py-3 text-right text-sm font-medium text-slate-500">
              Total
            </td>
            <td className="px-4 py-3 text-right text-base font-semibold text-slate-900 tabular-nums">{formatMoney(order.total)}</td>
          </tr>
        </tfoot>
      </Table>
    </>
  );
}
