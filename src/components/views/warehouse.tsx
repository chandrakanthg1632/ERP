"use client";

import { formKey } from "@/lib/use-form-action";
import Link from "next/link";
import { useActionState } from "react";
import { deleteLocation, saveLocation, stockAt, transferStock } from "@/lib/warehouse-actions";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { useErpData } from "@/lib/store";
import type { FormState, Location, Product } from "@/lib/types";
import { ActionButton } from "../action-button";
import { FormError, SavedNotice, SelectField, SubmitButton, TextField } from "../form-fields";
import { Badge, Card, EmptyRow, PageHeader, StatCard, Table, TableSkeleton, Td, Th } from "../ui";

function TransferForm({ products, locations }: { products: Product[]; locations: Location[] }) {
  const [state, formAction] = useActionState<FormState, FormData>(transferStock, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const opts = locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }));
  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-slate-900">Transfer stock</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">Move items between locations. Total stock doesn&apos;t change.</p>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <SavedNotice show={state.ok}>Transfer recorded.</SavedNotice>
        <SelectField label="Product" name="product_id" placeholder="Select…" options={products.map((p) => ({ value: p.id, label: `${p.sku} — ${p.name}` }))} defaultValue={v.product_id} error={e.product_id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="From" name="from_id" options={opts} defaultValue={v.from_id ?? locations.find((l) => l.is_main)?.id} error={e.from_id} />
          <SelectField label="To" name="to_id" placeholder="Select…" options={opts} defaultValue={v.to_id} error={e.to_id} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Quantity" name="quantity" type="number" min={1} step={1} defaultValue={v.quantity ?? ""} error={e.quantity} />
          <TextField label="Note" name="note" maxLength={200} defaultValue={v.note ?? ""} error={e.note} placeholder="Optional" />
        </div>
        <SubmitButton>Transfer</SubmitButton>
      </form>
    </Card>
  );
}

export function WarehouseStockView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const locations = [...data.locations].sort((a, b) => Number(b.is_main) - Number(a.is_main) || a.code.localeCompare(b.code));
  const products = [...data.products].sort((a, b) => a.name.localeCompare(b.name));
  const valueAt = (locId: number) => products.reduce((s, p) => s + Math.max(stockAt(data, p.id, locId), 0) * p.cost_price, 0);

  return (
    <>
      <PageHeader title="Stock by location" description="Where every item sits across your warehouses and stores." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {locations.slice(0, 4).map((l) => (
          <StatCard key={l.id} label={l.name} value={formatMoney(valueAt(l.id))} hint={`${l.code} · stock value at cost`} />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                {locations.map((l) => (
                  <Th key={l.id} align="right">
                    {l.code}
                  </Th>
                ))}
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {products.length === 0 && <EmptyRow colSpan={locations.length + 2}>No products.</EmptyRow>}
              {products.map((p) => (
                <tr key={p.id}>
                  <Td>
                    <Link href={`/products/view/?id=${p.id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                      {p.name}
                    </Link>
                    <span className="ml-2 font-mono text-xs text-slate-400">{p.sku}</span>
                  </Td>
                  {locations.map((l) => {
                    const q = stockAt(data, p.id, l.id);
                    return (
                      <Td key={l.id} align="right" className={q < 0 ? "font-medium text-red-600" : q === 0 ? "text-slate-300" : ""}>
                        {formatNumber(q)}
                      </Td>
                    );
                  })}
                  <Td align="right" className="font-medium text-slate-900">
                    {formatNumber(p.stock_qty)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <p className="mt-2 text-xs text-slate-400">
            Sales, purchases and production change the main warehouse. A negative figure means stock sold from the main warehouse was actually held elsewhere: transfer it back.
          </p>
        </div>
        <TransferForm products={products} locations={locations} />
      </div>
    </>
  );
}

function LocationForm() {
  const [state, formAction] = useActionState<FormState, FormData>(saveLocation, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <Card className="p-5">
      <h2 className="mb-4 text-base font-semibold text-slate-900">Add location</h2>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <SavedNotice show={state.ok}>Location added.</SavedNotice>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Code" name="code" maxLength={12} placeholder="e.g. NORTH" defaultValue={v.code ?? ""} error={e.code} />
          <div className="sm:col-span-2">
            <TextField label="Name" name="name" maxLength={80} defaultValue={v.name ?? ""} error={e.name} />
          </div>
        </div>
        <TextField label="Address" name="address" maxLength={200} defaultValue={v.address ?? ""} error={e.address} placeholder="Optional" />
        <SubmitButton>Add location</SubmitButton>
      </form>
    </Card>
  );
}

export function LocationsView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const units = (locId: number) => data.products.reduce((s, p) => s + Math.max(stockAt(data, p.id, locId), 0), 0);
  return (
    <>
      <PageHeader title="Locations" description="Warehouses, stores and other places you keep stock." />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Name</Th>
                <Th>Address</Th>
                <Th align="right">Units held</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {data.locations.map((l) => (
                <tr key={l.id}>
                  <Td className="font-mono font-medium text-slate-900">{l.code}</Td>
                  <Td>
                    {l.name} {l.is_main && <Badge tone="active">main</Badge>}
                  </Td>
                  <Td className="whitespace-normal">{l.address ?? "—"}</Td>
                  <Td align="right">{formatNumber(units(l.id))}</Td>
                  <Td align="right">
                    {!l.is_main && (
                      <ActionButton variant="danger" confirmText={`Delete ${l.name}?`} action={() => deleteLocation(l.id)}>
                        Delete
                      </ActionButton>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <LocationForm />
      </div>
    </>
  );
}

export function TransfersView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const loc = new Map(data.locations.map((l) => [l.id, l]));
  const product = new Map(data.products.map((p) => [p.id, p]));
  const rows = [...data.transfers].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <>
      <PageHeader title="Transfer history" description={`${rows.length} transfer${rows.length === 1 ? "" : "s"}`} />
      <Table>
        <thead>
          <tr>
            <Th>When</Th>
            <Th>Product</Th>
            <Th>From</Th>
            <Th>To</Th>
            <Th align="right">Quantity</Th>
            <Th>Note</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.length === 0 && <EmptyRow colSpan={6}>No transfers yet.</EmptyRow>}
          {rows.map((t) => (
            <tr key={t.id}>
              <Td>{formatDateTime(t.created_at)}</Td>
              <Td>{product.get(t.product_id)?.name ?? "Deleted product"}</Td>
              <Td>{loc.get(t.from_id)?.name ?? "Deleted location"}</Td>
              <Td>{loc.get(t.to_id)?.name ?? "Deleted location"}</Td>
              <Td align="right" className="font-medium text-slate-900">
                {formatNumber(t.quantity)}
              </Td>
              <Td className="whitespace-normal">{t.note ?? "—"}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
