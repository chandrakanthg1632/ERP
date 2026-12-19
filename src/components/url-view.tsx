"use client";

import { useSearchParams } from "next/navigation";
import type { ComponentType } from "react";
import { CrmPipelineView, LeadDetailView, LeadFormView } from "./views/crm";
import { InvoiceDetailView, InvoiceListView, NewInvoiceView } from "./views/finance";
import { EmployeeFormView, EmployeeListView, LeaveView, PayrollDetailView } from "./views/hr";
import { WorkOrderDetailView, WorkOrderListView } from "./views/manufacturing";
import { OrderDetailView, OrderListView } from "./views/orders";
import { PartyFormView, PartyListView } from "./views/parties";
import { ProductDetailView, ProductFormView, ProductListView } from "./views/products";
import { ProjectDetailView, ProjectFormView, ProjectListView } from "./views/projects";
import { UserFormView } from "./views/settings";

// Views that take values from the URL. Pages pass the view's name (a string) because a component
// can't be passed from a server page to a client component.
const VIEWS = {
  CrmPipelineView,
  LeadDetailView,
  LeadFormView,
  InvoiceDetailView,
  InvoiceListView,
  NewInvoiceView,
  EmployeeFormView,
  EmployeeListView,
  LeaveView,
  PayrollDetailView,
  WorkOrderDetailView,
  WorkOrderListView,
  OrderDetailView,
  OrderListView,
  PartyFormView,
  PartyListView,
  ProductDetailView,
  ProductFormView,
  ProductListView,
  ProjectDetailView,
  ProjectFormView,
  ProjectListView,
  UserFormView,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>;

export type UrlParam = { prop: string; param: string; as?: "number" | "string" | "flag" };

/**
 * Renders a view with props read from the query string (e.g. ?id=5 or ?status=paid).
 * The site is a static export, so record ids live in the query string rather than the path.
 * Must be rendered inside <Suspense>.
 */
export function UrlView({ view, props = {}, params }: { view: string; props?: Record<string, unknown>; params: UrlParam[] }) {
  const sp = useSearchParams();
  const View = VIEWS[view];
  const fromUrl: Record<string, unknown> = {};
  for (const p of params) {
    const raw = sp.get(p.param) ?? undefined;
    fromUrl[p.prop] = p.as === "number" ? Number(raw) || undefined : p.as === "flag" ? raw === "1" : raw || undefined;
  }
  return <View {...props} {...fromUrl} />;
}
