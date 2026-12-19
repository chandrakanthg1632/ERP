import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { Product, StockMovement } from "@/lib/types";
import { EmptyRow, Table, Td, Th } from "./ui";

const REASONS: Record<StockMovement["reason"], string> = {
  opening: "Opening balance",
  sale: "Sale",
  sale_cancel: "Sale cancelled",
  purchase: "Purchase received",
  adjustment: "Adjustment",
  production_in: "Produced",
  production_out: "Used in production",
};

function referenceHref(ref: string) {
  const id = Number(ref.slice(3));
  if (!Number.isInteger(id) || id <= 0) return null;
  if (ref.startsWith("SO-")) return `/sales-orders/view/?id=${id}`;
  if (ref.startsWith("PO-")) return `/purchase-orders/view/?id=${id}`;
  if (ref.startsWith("WO-")) return `/manufacturing/work-orders/view/?id=${id}`;
  return null;
}

export function MovementsTable({
  movements,
  products,
  showProduct = true,
}: {
  movements: StockMovement[];
  products: Product[];
  showProduct?: boolean;
}) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return (
    <Table>
      <thead>
        <tr>
          <Th>When</Th>
          {showProduct && <Th>Product</Th>}
          <Th>Type</Th>
          <Th>Reference</Th>
          <Th align="right">Change</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">
        {movements.length === 0 && <EmptyRow colSpan={showProduct ? 5 : 4}>No stock movements yet.</EmptyRow>}
        {movements.map((m) => {
          const href = m.reference ? referenceHref(m.reference) : null;
          const product = byId.get(m.product_id);
          return (
            <tr key={m.id}>
              <Td className="text-slate-500">{formatDateTime(m.created_at)}</Td>
              {showProduct && (
                <Td>
                  <Link href={`/products/view/?id=${m.product_id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                    {product?.name ?? "Deleted product"}
                  </Link>
                  {product && <span className="ml-2 font-mono text-xs text-slate-400">{product.sku}</span>}
                </Td>
              )}
              <Td>
                {REASONS[m.reason]}
                {m.note && <span className="block text-xs text-slate-400">{m.note}</span>}
              </Td>
              <Td>
                {href ? (
                  <Link href={href} className="text-indigo-600 hover:underline">
                    {m.reference}
                  </Link>
                ) : (
                  <span className="text-slate-300">—</span>
                )}
              </Td>
              <Td align="right" className={`font-semibold ${m.quantity > 0 ? "text-emerald-600" : "text-red-600"}`}>
                {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
              </Td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Newest first. */
export function sortMovements(movements: StockMovement[]) {
  return [...movements].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
}
