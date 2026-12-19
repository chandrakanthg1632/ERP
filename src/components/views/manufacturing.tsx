"use client";

import Link from "next/link";
import { useState } from "react";
import { componentNeeds, createWorkOrder, deleteBom, saveBom, setWorkOrderStatus } from "@/lib/mfg-actions";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { WORK_ORDER_STATUSES, type Product, type WorkOrderStatus } from "@/lib/types";
import { ActionButton } from "../action-button";
import { FormError, SelectField, SubmitButton, TextField, inputClass } from "../form-fields";
import { Badge, BackLink, Card, EmptyRow, LinkButton, NotFoundCard, PageHeader, StatCard, StatusFilter, Table, TableSkeleton, Td, Th, buttonClass } from "../ui";

/* ---------- Work orders ---------- */

export function WorkOrderListView({ status }: { status?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const filter = status && (WORK_ORDER_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const bom = new Map(data.boms.map((b) => [b.id, b]));
  const product = new Map(data.products.map((p) => [p.id, p]));
  const rows = data.workOrders.filter((w) => !filter || w.status === filter).sort((a, b) => b.id - a.id);
  const count = (s: WorkOrderStatus) => data.workOrders.filter((w) => w.status === s).length;
  const unitsPlanned = data.workOrders
    .filter((w) => w.status === "planned" || w.status === "in_progress")
    .reduce((s, w) => s + (bom.get(w.bom_id)?.output_qty ?? 0) * w.batches, 0);

  return (
    <>
      <PageHeader
        title="Work orders"
        description="Turn components into finished products."
        actions={<LinkButton href="/manufacturing/work-orders/new">New work order</LinkButton>}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Planned" value={String(count("planned"))} />
        <StatCard label="In progress" value={String(count("in_progress"))} />
        <StatCard label="Units to produce" value={formatNumber(unitsPlanned)} hint="Planned and in progress" />
      </div>
      <StatusFilter path="/manufacturing" statuses={WORK_ORDER_STATUSES} active={filter} />
      <Table>
        <thead>
          <tr>
            <Th>Work order</Th>
            <Th>Product</Th>
            <Th align="right">Quantity</Th>
            <Th>Due</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.length === 0 && <EmptyRow colSpan={5}>No work orders.</EmptyRow>}
          {rows.map((w) => {
            const b = bom.get(w.bom_id);
            const p = b ? product.get(b.product_id) : undefined;
            return (
              <tr key={w.id} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/manufacturing/work-orders/view/?id=${w.id}`} className="font-medium text-indigo-600 hover:underline">
                    {w.wo_no}
                  </Link>
                </Td>
                <Td>{p?.name ?? b?.name ?? "—"}</Td>
                <Td align="right">
                  {formatNumber((b?.output_qty ?? 0) * w.batches)} <span className="text-slate-400">{p?.unit}</span>
                </Td>
                <Td>{w.due_date ? formatDate(w.due_date) : "—"}</Td>
                <Td>
                  <Badge tone={w.status}>{w.status}</Badge>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

export function NewWorkOrderView() {
  const data = useErpData();
  const [state, formAction] = useFormAction(createWorkOrder);
  const [bomId, setBomId] = useState("");
  const [batches, setBatches] = useState("1");
  if (!data) return <TableSkeleton rows={4} />;
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const product = new Map(data.products.map((p) => [p.id, p]));
  const chosen = data.boms.find((b) => String(b.id) === (bomId || v.bom_id));
  const n = Math.max(0, Math.floor(Number(batches) || 0));

  return (
    <>
      <BackLink href="/manufacturing">Work orders</BackLink>
      <PageHeader title="New work order" description="Components are taken from stock when the work order is completed." />
      {data.boms.length === 0 ? (
        <Card className="p-6 text-sm text-slate-600">
          Create a bill of materials first.{" "}
          <Link href="/manufacturing/boms/new" className="text-indigo-600 hover:underline">
            New bill of materials
          </Link>
        </Card>
      ) : (
        <Card className="max-w-2xl p-6">
          <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
            <FormError message={state.error} />
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Make</span>
                <select name="bom_id" value={bomId || v.bom_id || ""} onChange={(ev) => setBomId(ev.target.value)} className={inputClass} aria-invalid={e.bom_id ? true : undefined}>
                  <option value="">Select bill of materials…</option>
                  {data.boms.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.output_qty} × {product.get(b.product_id)?.name ?? "?"} per batch)
                    </option>
                  ))}
                </select>
                {e.bom_id && <span className="mt-1 block text-xs text-red-600">{e.bom_id[0]}</span>}
              </label>
              <TextField label="Batches" name="batches" type="number" min={1} step={1} value={batches} onChange={(ev) => setBatches(ev.target.value)} error={e.batches} />
              <TextField label="Due date" name="due_date" type="date" defaultValue={v.due_date ?? ""} error={e.due_date} />
              <TextField label="Notes" name="notes" maxLength={300} defaultValue={v.notes ?? ""} error={e.notes} placeholder="Optional" />
            </div>
            {chosen && (
              <div className="rounded-lg bg-slate-50 p-4 text-sm">
                <p className="mb-2 font-medium text-slate-700">
                  Produces {formatNumber(chosen.output_qty * n)} × {product.get(chosen.product_id)?.name}. Needs:
                </p>
                <ul className="space-y-1">
                  {chosen.lines.map((l) => {
                    const p = product.get(l.product_id);
                    const need = l.quantity * n;
                    const short = p ? p.stock_qty < need : true;
                    return (
                      <li key={l.product_id} className="flex justify-between tabular-nums">
                        <span>{p?.name ?? "Deleted product"}</span>
                        <span className={short ? "font-medium text-red-600" : "text-slate-600"}>
                          {formatNumber(need)} needed · {formatNumber(p?.stock_qty ?? 0)} in stock
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <SubmitButton>Create work order</SubmitButton>
              <Link href="/manufacturing" className={buttonClass("secondary")}>
                Cancel
              </Link>
            </div>
          </form>
        </Card>
      )}
    </>
  );
}

export function WorkOrderDetailView({ id }: { id: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const wo = data.workOrders.find((w) => w.id === id);
  if (!wo) return <NotFoundCard what="work order" href="/manufacturing" />;
  const bom = data.boms.find((b) => b.id === wo.bom_id);
  const product = new Map(data.products.map((p) => [p.id, p]));
  const finished = bom ? product.get(bom.product_id) : undefined;
  const needs = componentNeeds(data, wo.bom_id, wo.batches);
  const actions: { to: WorkOrderStatus; label: string; variant: "primary" | "danger"; confirm?: string }[] =
    wo.status === "planned"
      ? [
          { to: "in_progress", label: "Start production", variant: "primary" },
          { to: "cancelled", label: "Cancel", variant: "danger", confirm: "Cancel this work order?" },
        ]
      : wo.status === "in_progress"
        ? [
            { to: "completed", label: "Complete", variant: "primary", confirm: "Complete production? Components are taken from stock and finished goods added." },
            { to: "cancelled", label: "Cancel", variant: "danger", confirm: "Cancel this work order?" },
          ]
        : [];

  return (
    <>
      <BackLink href="/manufacturing">Work orders</BackLink>
      <PageHeader
        title={wo.wo_no}
        description={bom?.name}
        actions={actions.map((a) => (
          <ActionButton key={a.to} variant={a.variant} confirmText={a.confirm} action={() => setWorkOrderStatus(id, a.to)}>
            {a.label}
          </ActionButton>
        ))}
      />
      <Card className="mb-6 grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Status", <Badge key="s" tone={wo.status}>{wo.status}</Badge>],
          [
            "Produces",
            finished ? (
              <Link key="p" href={`/products/view/?id=${finished.id}`} className="font-medium hover:text-indigo-600">
                {formatNumber((bom?.output_qty ?? 0) * wo.batches)} × {finished.name}
              </Link>
            ) : (
              "—"
            ),
          ],
          ["Due", wo.due_date ? formatDate(wo.due_date) : "—"],
          ["Completed", wo.completed_at ? formatDateTime(wo.completed_at) : "—"],
        ].map(([label, value]) => (
          <div key={label as string}>
            <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
            <div className="mt-1 text-sm text-slate-900">{value}</div>
          </div>
        ))}
        {wo.notes && <p className="text-sm text-slate-600 sm:col-span-2 lg:col-span-4">{wo.notes}</p>}
      </Card>
      <h2 className="mb-3 text-base font-semibold text-slate-900">Components</h2>
      <Table>
        <thead>
          <tr>
            <Th>Component</Th>
            <Th align="right">Per batch</Th>
            <Th align="right">Needed</Th>
            <Th align="right">In stock</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {(bom?.lines ?? []).map((l) => {
            const p = product.get(l.product_id);
            const need = needs.get(l.product_id) ?? 0;
            const short = wo.status !== "completed" && wo.status !== "cancelled" && (p?.stock_qty ?? 0) < need;
            return (
              <tr key={l.product_id}>
                <Td>{p ? <Link href={`/products/view/?id=${p.id}`} className="font-medium text-slate-900 hover:text-indigo-600">{p.name}</Link> : "Deleted product"}</Td>
                <Td align="right">{l.quantity}</Td>
                <Td align="right">{formatNumber(need)}</Td>
                <Td align="right" className={short ? "font-medium text-red-600" : ""}>
                  {formatNumber(p?.stock_qty ?? 0)}
                  {short && " (short)"}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

/* ---------- Bills of materials ---------- */

export function BomListView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const product = new Map(data.products.map((p) => [p.id, p]));
  return (
    <>
      <PageHeader
        title="Bills of materials"
        description="Recipes: which components make one batch of a finished product."
        actions={<LinkButton href="/manufacturing/boms/new">New bill of materials</LinkButton>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {data.boms.length === 0 && <Card className="p-6 text-sm text-slate-500">No bills of materials yet.</Card>}
        {data.boms.map((b) => {
          const p = product.get(b.product_id);
          const cost = b.lines.reduce((s, l) => s + (product.get(l.product_id)?.cost_price ?? 0) * l.quantity, 0) / b.output_qty;
          return (
            <Card key={b.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold text-slate-900">{b.name}</h2>
                  <p className="text-sm text-slate-500">
                    Makes {b.output_qty} × {p?.name ?? "deleted product"} per batch · component cost {cost.toFixed(2)} per unit
                  </p>
                </div>
                <ActionButton variant="danger" confirmText="Delete this bill of materials?" action={() => deleteBom(b.id)}>
                  Delete
                </ActionButton>
              </div>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {b.lines.map((l) => (
                  <li key={l.product_id} className="flex justify-between py-1.5">
                    <span>{product.get(l.product_id)?.name ?? "Deleted product"}</span>
                    <span className="text-slate-600 tabular-nums">× {l.quantity}</span>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function ComponentRows({ products }: { products: Product[] }) {
  const [rows, setRows] = useState([0, 1]);
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">Components per batch</legend>
      <div className="space-y-2">
        {rows.map((key, i) => (
          <div key={key} className="flex gap-2">
            <select name="component_id" aria-label={`Component ${i + 1}`} defaultValue="" className={`${inputClass} flex-1`}>
              <option value="">Select component…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>
            <input name="component_qty" aria-label={`Quantity ${i + 1}`} type="number" min={1} step={1} defaultValue={1} className={`${inputClass} w-24`} />
            <button type="button" onClick={() => setRows((r) => r.filter((k) => k !== key))} className={buttonClass("secondary")} aria-label={`Remove component ${i + 1}`} disabled={rows.length === 1}>
              ✕
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows((r) => [...r, Math.max(...r) + 1])} className="mt-2 text-sm font-medium text-indigo-600 hover:underline">
        + Add component
      </button>
    </fieldset>
  );
}

export function NewBomView() {
  const data = useErpData();
  const [state, formAction] = useFormAction(saveBom);
  if (!data) return <TableSkeleton rows={4} />;
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const products = [...data.products].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <BackLink href="/manufacturing/boms">Bills of materials</BackLink>
      <PageHeader title="New bill of materials" />
      <Card className="max-w-2xl p-6">
        <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
          <FormError message={state.error} />
          <TextField label="Name" name="name" maxLength={120} defaultValue={v.name ?? ""} error={e.name} placeholder="e.g. Shelf Bracket Kit" />
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <SelectField label="Finished product" name="product_id" placeholder="Select…" options={products.map((p) => ({ value: p.id, label: `${p.sku} — ${p.name}` }))} defaultValue={v.product_id} error={e.product_id} />
            </div>
            <TextField label="Units per batch" name="output_qty" type="number" min={1} step={1} defaultValue={v.output_qty ?? "1"} error={e.output_qty} />
          </div>
          <ComponentRows products={products} />
          <div className="flex gap-2 pt-2">
            <SubmitButton>Save</SubmitButton>
            <Link href="/manufacturing/boms" className={buttonClass("secondary")}>
              Cancel
            </Link>
          </div>
        </form>
      </Card>
    </>
  );
}
