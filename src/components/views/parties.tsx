"use client";

import Link from "next/link";
import { deleteParty, saveParty } from "@/lib/actions";
import { useErpData } from "@/lib/store";
import type { PartyKind } from "@/lib/types";
import { ActionButton } from "../action-button";
import { PartyForm } from "../party-form";
import { EmptyRow, LinkButton, NotFoundCard, PageHeader, SearchForm, Table, TableSkeleton, Td, Th } from "../ui";

const LABELS = {
  customers: { plural: "Customers", singular: "customer", orders: "Sales orders" },
  suppliers: { plural: "Suppliers", singular: "supplier", orders: "Purchase orders" },
} as const;

const matches = (q: string, ...fields: (string | null)[]) =>
  fields.some((f) => f?.toLowerCase().includes(q.toLowerCase()));

export function PartyListView({ kind, q }: { kind: PartyKind; q?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const l = LABELS[kind];
  const orders = kind === "customers" ? data.salesOrders : data.purchaseOrders;
  const rows = data[kind]
    .filter((p) => !q || matches(q, p.name, p.email, p.phone))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title={l.plural}
        description={`${rows.length} ${rows.length === 1 ? l.singular : l.plural.toLowerCase()}${q ? ` matching "${q}"` : ""}`}
        actions={<LinkButton href={`/${kind}/new`}>New {l.singular}</LinkButton>}
      />
      <SearchForm placeholder="Search name, email or phone" defaultValue={q} />
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Phone</Th>
            <Th>Address</Th>
            <Th align="right">{l.orders}</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.length === 0 && (
            <EmptyRow colSpan={6}>
              {q ? "Nothing matches your search." : `No ${l.plural.toLowerCase()} yet. Add your first one.`}
            </EmptyRow>
          )}
          {rows.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <Td className="font-medium text-slate-900">{p.name}</Td>
              <Td>{p.email ?? <span className="text-slate-300">—</span>}</Td>
              <Td>{p.phone ?? <span className="text-slate-300">—</span>}</Td>
              <Td className="max-w-64 truncate">{p.address ?? <span className="text-slate-300">—</span>}</Td>
              <Td align="right">{orders.filter((o) => o.party_id === p.id).length}</Td>
              <Td align="right">
                <div className="flex items-start justify-end gap-2">
                  <Link href={`/${kind}/edit/?id=${p.id}`} className="px-2 py-1.5 text-xs font-medium text-indigo-600 hover:underline">
                    Edit
                  </Link>
                  <ActionButton
                    variant="danger"
                    action={() => deleteParty(kind, p.id)}
                    confirmText={`Delete ${p.name}? This can't be undone.`}
                  >
                    Delete
                  </ActionButton>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

export function PartyFormView({ kind, id }: { kind: PartyKind; id?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={3} />;
  const l = LABELS[kind];
  const party = id ? data[kind].find((p) => p.id === id) : null;
  if (id && !party) return <NotFoundCard what={l.singular} href={`/${kind}`} />;

  return (
    <>
      <PageHeader title={party ? `Edit ${l.singular}` : `New ${l.singular}`} description={party?.name} />
      <PartyForm action={saveParty.bind(null, kind, party?.id ?? null)} party={party} cancelHref={`/${kind}`} />
    </>
  );
}
