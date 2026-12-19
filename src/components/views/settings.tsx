"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { deleteUser, saveSettings, saveUser } from "@/lib/settings-actions";
import { formatDate } from "@/lib/format";
import { getState, importData, resetDemoData, useErpData } from "@/lib/store";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { USER_ROLES, type AppUser, type FormState } from "@/lib/types";
import { ActionButton } from "../action-button";
import { CheckboxField, FormError, SavedNotice, SelectField, SubmitButton, TextField } from "../form-fields";
import { Badge, BackLink, Card, LinkButton, NotFoundCard, PageHeader, Table, TableSkeleton, Td, Th, buttonClass } from "../ui";

/* ---------- Company ---------- */

export function CompanySettingsView() {
  const data = useErpData();
  const [state, formAction] = useActionState<FormState, FormData>(saveSettings, {});
  if (!data) return <TableSkeleton rows={4} />;
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const s = data.settings;
  const val = (k: keyof typeof s) => v[k] ?? (s[k] != null ? String(s[k]) : "");
  return (
    <>
      <PageHeader title="Company" description="Your business details and defaults used across the app." />
      <Card className="max-w-3xl p-6">
        <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
          <FormError message={state.error} />
          <SavedNotice show={state.ok}>Settings saved.</SavedNotice>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Company name" name="company_name" maxLength={120} defaultValue={val("company_name")} error={e.company_name} hint="Shown in the sidebar" />
            <TextField label="Tax / VAT number" name="tax_id" maxLength={40} defaultValue={val("tax_id")} error={e.tax_id} />
            <TextField label="Email" name="email" type="email" defaultValue={val("email")} error={e.email} />
            <TextField label="Phone" name="phone" type="tel" defaultValue={val("phone")} error={e.phone} />
          </div>
          <TextField label="Address" name="address" maxLength={255} defaultValue={val("address")} error={e.address} />
          <fieldset className="rounded-lg border border-slate-200 p-4">
            <legend className="px-1 text-sm font-medium text-slate-700">Invoice defaults</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField label="Default tax rate (%)" name="default_tax_rate" type="number" min={0} max={100} step="0.01" defaultValue={val("default_tax_rate")} error={e.default_tax_rate} hint="Pre-filled on new customer invoices" />
              <TextField label="Payment terms (days)" name="payment_terms_days" type="number" min={0} max={365} step={1} defaultValue={val("payment_terms_days")} error={e.payment_terms_days} hint="Sets the default due date" />
            </div>
          </fieldset>
          <SubmitButton>Save settings</SubmitButton>
        </form>
      </Card>
    </>
  );
}

/* ---------- Users ---------- */

export function UsersView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const users = [...data.users].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <PageHeader title="Users" description="People who use the system and what they can do." actions={<LinkButton href="/settings/users/new">Add user</LinkButton>} />
      <p className="mb-4 rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200 ring-inset">
        Demo mode: everyone signs in with the shared demo account (user / user). Roles here are recorded but not enforced yet.
      </p>
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Username</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Added</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {users.map((u) => (
            <tr key={u.id}>
              <Td>
                <Link href={`/settings/users/view/?id=${u.id}`} className="font-medium text-indigo-600 hover:underline">
                  {u.name}
                </Link>
                {u.email && <p className="text-xs text-slate-400">{u.email}</p>}
              </Td>
              <Td className="font-mono">{u.username}</Td>
              <Td>
                <Badge tone={u.role}>{u.role}</Badge>
              </Td>
              <Td>
                <Badge tone={u.active ? "active" : "inactive"}>{u.active ? "active" : "disabled"}</Badge>
              </Td>
              <Td>{formatDate(u.created_at)}</Td>
              <Td align="right">
                <ActionButton variant="danger" confirmText={`Remove ${u.name}?`} action={() => deleteUser(u.id)}>
                  Remove
                </ActionButton>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <Card className="mt-6 p-5">
        <h2 className="text-base font-semibold text-slate-900">What each role is for</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-medium text-slate-800">Admin</dt>
            <dd className="text-slate-500">Everything, including settings and users.</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-800">Manager</dt>
            <dd className="text-slate-500">All business records, approvals and payroll.</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-800">Staff</dt>
            <dd className="text-slate-500">Day-to-day orders, stock and time logging.</dd>
          </div>
        </dl>
      </Card>
    </>
  );
}

function UserForm({ user, action }: { user?: AppUser; action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const val = (k: keyof AppUser, fallback = "") => v[k] ?? (user?.[k] != null ? String(user[k]) : fallback);
  return (
    <Card className="max-w-2xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Full name" name="name" maxLength={120} defaultValue={val("name")} error={e.name} />
          <TextField label="Username" name="username" maxLength={40} defaultValue={val("username")} error={e.username} />
          <TextField label="Email" name="email" type="email" defaultValue={val("email")} error={e.email} />
          <SelectField label="Role" name="role" options={USER_ROLES} defaultValue={val("role", "staff")} error={e.role} className="capitalize" />
        </div>
        <CheckboxField label="Active" name="active" defaultChecked={state.values ? v.active === "on" : (user?.active ?? true)} />
        <div className="flex gap-2 pt-2">
          <SubmitButton>{user ? "Save changes" : "Add user"}</SubmitButton>
          <Link href="/settings/users" className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}

export function UserFormView({ id }: { id?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const user = id ? data.users.find((u) => u.id === id) : undefined;
  if (id && !user) return <NotFoundCard what="user" href="/settings/users" />;
  return (
    <>
      <BackLink href="/settings/users">Users</BackLink>
      <PageHeader title={user ? `Edit ${user.name}` : "Add user"} />
      <UserForm user={user} action={saveUser.bind(null, id ?? null)} />
    </>
  );
}

/* ---------- Data ---------- */

export function DataView() {
  const data = useErpData();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  if (!data) return <TableSkeleton rows={3} />;
  const counts: [string, number][] = [
    ["Customers", data.customers.length],
    ["Suppliers", data.suppliers.length],
    ["Products", data.products.length],
    ["Sales orders", data.salesOrders.length],
    ["Purchase orders", data.purchaseOrders.length],
    ["Invoices & bills", data.invoices.length],
    ["Leads", data.leads.length],
    ["Employees", data.employees.length],
    ["Work orders", data.workOrders.length],
    ["Projects", data.projects.length],
  ];

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMessage({ ok: true, text: "Backup downloaded." });
  };

  const importJson = async (f: File) => {
    try {
      const err = importData(JSON.parse(await f.text()));
      setMessage(err ? { ok: false, text: err } : { ok: true, text: `Restored from ${f.name}.` });
    } catch {
      setMessage({ ok: false, text: "That file isn't valid JSON." });
    }
    if (file.current) file.current.value = "";
  };

  return (
    <>
      <PageHeader title="Data" description="Everything is stored in this browser. Back it up, restore it, or start over." />
      {message && (
        <p role="status" className={`mb-4 rounded-md px-4 py-3 text-sm ring-1 ring-inset ${message.ok ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-700 ring-red-200"}`}>
          {message.text}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Back up</h2>
          <p className="mt-1 mb-4 text-sm text-slate-500">Download all records as a JSON file.</p>
          <button type="button" onClick={exportJson} className={buttonClass("primary")}>
            Download backup
          </button>
        </Card>
        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Restore</h2>
          <p className="mt-1 mb-4 text-sm text-slate-500">Replace everything here with a backup file.</p>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            aria-label="Backup file"
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              if (f && window.confirm(`Replace all current data with ${f.name}?`)) importJson(f);
            }}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
          />
        </Card>
        <Card className="p-5">
          <h2 className="text-base font-semibold text-slate-900">Reset</h2>
          <p className="mt-1 mb-4 text-sm text-slate-500">Throw away your changes and reload the demo data.</p>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Reset all data to the demo set? Your changes in this browser will be lost.")) {
                resetDemoData();
                setMessage({ ok: true, text: "Demo data restored." });
              }
            }}
            className={buttonClass("danger")}
          >
            Reset demo data
          </button>
        </Card>
      </div>
      <h2 className="mt-8 mb-3 text-base font-semibold text-slate-900">What&apos;s stored</h2>
      <Table>
        <thead>
          <tr>
            <Th>Record type</Th>
            <Th align="right">Count</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {counts.map(([label, n]) => (
            <tr key={label}>
              <Td>{label}</Td>
              <Td align="right">{n}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
