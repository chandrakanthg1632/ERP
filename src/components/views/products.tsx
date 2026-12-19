"use client";

import Link from "next/link";
import { deleteProduct, saveProduct } from "@/lib/actions";
import { formatMoney, formatNumber } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { ActionButton } from "../action-button";
import { MovementsTable, sortMovements } from "../movements-table";
import { ProductForm } from "../product-form";
import { StockAdjustForm } from "../stock-adjust-form";
import {
  Badge,
  EmptyRow,
  LinkButton,
  NotFoundCard,
  PageHeader,
  SearchForm,
  StatCard,
  Table,
  TableSkeleton,
  Td,
  Th,
} from "../ui";

export function ProductListView({ q, low }: { q?: string; low: boolean }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const supplierName = new Map(data.suppliers.map((s) => [s.id, s.name]));
  const needle = q?.toLowerCase();
  const products = data.products
    .filter((p) => !needle || [p.name, p.sku, p.category].some((f) => f?.toLowerCase().includes(needle)))
    .filter((p) => !low || p.stock_qty <= p.reorder_level)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} product${products.length === 1 ? "" : "s"}${low ? " at or below reorder level" : ""}`}
        actions={<LinkButton href="/products/new">New product</LinkButton>}
      />
      <SearchForm placeholder="Search name, SKU or category" defaultValue={q}>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" name="low" value="1" defaultChecked={low} className="size-4 rounded border-slate-300 accent-indigo-600" />
          Low stock only
        </label>
      </SearchForm>
      <Table>
        <thead>
          <tr>
            <Th>SKU</Th>
            <Th>Name</Th>
            <Th>Category</Th>
            <Th>Supplier</Th>
            <Th align="right">Cost</Th>
            <Th align="right">Price</Th>
            <Th align="right">Stock</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {products.length === 0 && (
            <EmptyRow colSpan={8}>{q || low ? "No products match these filters." : "No products yet. Add your first one."}</EmptyRow>
          )}
          {products.map((p) => {
            const isLow = p.stock_qty <= p.reorder_level;
            return (
              <tr key={p.id} className="hover:bg-slate-50">
                <Td className="font-mono text-xs">{p.sku}</Td>
                <Td>
                  <Link href={`/products/view/?id=${p.id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                    {p.name}
                  </Link>
                </Td>
                <Td>{p.category ?? <span className="text-slate-300">—</span>}</Td>
                <Td>{(p.supplier_id && supplierName.get(p.supplier_id)) ?? <span className="text-slate-300">—</span>}</Td>
                <Td align="right">{formatMoney(p.cost_price)}</Td>
                <Td align="right">{formatMoney(p.sale_price)}</Td>
                <Td align="right">
                  <span className="inline-flex items-center gap-2">
                    {isLow && <Badge tone="low">Low</Badge>}
                    <span className={isLow ? "font-semibold text-red-600" : ""}>{p.stock_qty}</span>
                    <span className="text-slate-400">{p.unit}</span>
                  </span>
                </Td>
                <Td align="right">
                  <div className="flex items-start justify-end gap-2">
                    <Link href={`/products/edit/?id=${p.id}`} className="px-2 py-1.5 text-xs font-medium text-indigo-600 hover:underline">
                      Edit
                    </Link>
                    <ActionButton
                      variant="danger"
                      action={() => deleteProduct(p.id)}
                      confirmText={`Delete ${p.name}? This can't be undone.`}
                    >
                      Delete
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}

export function ProductDetailView({ id }: { id: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const product = data.products.find((p) => p.id === id);
  if (!product) return <NotFoundCard what="product" href="/products" />;
  const supplier = data.suppliers.find((s) => s.id === product.supplier_id);
  const movements = sortMovements(data.movements.filter((m) => m.product_id === id)).slice(0, 50);
  const isLow = product.stock_qty <= product.reorder_level;

  return (
    <>
      <PageHeader
        title={product.name}
        description={[product.sku, product.category, supplier?.name].filter(Boolean).join(" · ")}
        actions={
          <LinkButton href={`/products/edit/?id=${product.id}`} variant="secondary">
            Edit product
          </LinkButton>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="In stock"
          value={`${formatNumber(product.stock_qty)} ${product.unit}`}
          hint={`Reorder at ${product.reorder_level}`}
          tone={isLow ? "warning" : "default"}
        />
        <StatCard label="Sale price" value={formatMoney(product.sale_price)} />
        <StatCard label="Cost price" value={formatMoney(product.cost_price)} />
        <StatCard label="Stock value (cost)" value={formatMoney(product.stock_qty * product.cost_price)} />
      </div>
      {isLow && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          <Badge tone="low">Low stock</Badge> Consider raising a{" "}
          <Link href="/purchase-orders/new" className="text-indigo-600 hover:underline">
            purchase order
          </Link>
          .
        </p>
      )}
      <h2 className="mt-8 mb-3 text-base font-semibold text-slate-900">Stock history</h2>
      <MovementsTable movements={movements} products={data.products} showProduct={false} />
    </>
  );
}

export function ProductFormView({ id }: { id?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const product = id ? data.products.find((p) => p.id === id) : null;
  if (id && !product) return <NotFoundCard what="product" href="/products" />;
  const suppliers = [...data.suppliers].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title={product ? "Edit product" : "New product"}
        description={product ? `${product.sku} · ${product.name}` : undefined}
      />
      <ProductForm action={saveProduct.bind(null, product?.id ?? null)} product={product} suppliers={suppliers} />
    </>
  );
}

export function InventoryView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const products = [...data.products].sort((a, b) => a.name.localeCompare(b.name));
  const movements = sortMovements(data.movements).slice(0, 100);

  return (
    <>
      <PageHeader title="Inventory" description="Every stock change from orders, receipts and manual adjustments." />
      <div className="grid gap-6 xl:grid-cols-3">
        <div>
          <StockAdjustForm products={products} />
        </div>
        <div className="min-w-0 xl:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Latest 100 movements</h2>
          <MovementsTable movements={movements} products={data.products} />
        </div>
      </div>
    </>
  );
}
