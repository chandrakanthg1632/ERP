"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { createPayrollRun, deletePayrollRun, payPayrollRun, requestLeave, saveEmployee, setLeaveStatus } from "@/lib/hr-actions";
import { formatDate, formatMoney, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { DEPARTMENTS, LEAVE_STATUSES, LEAVE_TYPES, type Employee, type FormState } from "@/lib/types";
import { ActionButton } from "../action-button";
import { CheckboxField, FormError, SavedNotice, SelectField, SubmitButton, TextAreaField, TextField } from "../form-fields";
import { Badge, BackLink, Card, EmptyRow, LinkButton, NotFoundCard, PageHeader, StatCard, StatusFilter, Table, TableSkeleton, Td, Th, buttonClass } from "../ui";

const monthLabel = (period: string) =>
  new Date(`${period}-01T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" });

const daysInclusive = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;

/* ---------- Employees ---------- */

export function EmployeeListView({ status }: { status?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const filter = status === "active" || status === "inactive" ? status : undefined;
  const rows = data.employees
    .filter((e) => !filter || (filter === "active") === e.active)
    .sort((a, b) => a.name.localeCompare(b.name));
  const active = data.employees.filter((e) => e.active);
  const today = toDateInput();
  const onLeave = data.leaves.filter((l) => l.status === "approved" && l.from <= today && l.to >= today).length;

  return (
    <>
      <PageHeader title="Employees" description="Your team, their roles and pay." actions={<LinkButton href="/hr/employees/new">Add employee</LinkButton>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Active employees" value={String(active.length)} hint={`${new Set(active.map((e) => e.department)).size} departments`} />
        <StatCard label="Monthly payroll" value={formatMoney(active.reduce((s, e) => s + e.salary, 0))} hint="Gross salaries" />
        <StatCard label="On leave today" value={String(onLeave)} hint="Approved leave" />
      </div>
      <StatusFilter path="/hr" statuses={["active", "inactive"]} active={filter} />
      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Department</Th>
            <Th>Job title</Th>
            <Th>Joined</Th>
            <Th>Status</Th>
            <Th align="right">Monthly salary</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.length === 0 && <EmptyRow colSpan={6}>No employees.</EmptyRow>}
          {rows.map((e) => (
            <tr key={e.id} className="hover:bg-slate-50">
              <Td>
                <Link href={`/hr/employees/view/?id=${e.id}`} className="font-medium text-indigo-600 hover:underline">
                  {e.name}
                </Link>
                {e.email && <p className="text-xs text-slate-400">{e.email}</p>}
              </Td>
              <Td>{e.department}</Td>
              <Td>{e.job_title}</Td>
              <Td>{formatDate(e.join_date)}</Td>
              <Td>
                <Badge tone={e.active ? "active" : "inactive"}>{e.active ? "active" : "inactive"}</Badge>
              </Td>
              <Td align="right" className="font-medium text-slate-900">
                {formatMoney(e.salary)}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

function EmployeeForm({ employee, action }: { employee?: Employee; action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const val = (k: keyof Employee, fallback = "") => v[k] ?? (employee?.[k] != null ? String(employee[k]) : fallback);
  return (
    <Card className="max-w-3xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Full name" name="name" maxLength={120} defaultValue={val("name")} error={e.name} />
          <TextField label="Job title" name="job_title" maxLength={80} defaultValue={val("job_title")} error={e.job_title} />
          <TextField label="Email" name="email" type="email" defaultValue={val("email")} error={e.email} />
          <TextField label="Phone" name="phone" type="tel" defaultValue={val("phone")} error={e.phone} />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField label="Department" name="department" options={DEPARTMENTS} defaultValue={val("department", "Operations")} error={e.department} />
          <TextField label="Join date" name="join_date" type="date" defaultValue={val("join_date", toDateInput())} error={e.join_date} />
          <TextField label="Monthly salary (gross)" name="salary" type="number" min={0} step="0.01" defaultValue={val("salary")} error={e.salary} />
        </div>
        <CheckboxField label="Active (included in payroll)" name="active" defaultChecked={state.values ? v.active === "on" : (employee?.active ?? true)} />
        <div className="flex gap-2 pt-2">
          <SubmitButton>{employee ? "Save changes" : "Add employee"}</SubmitButton>
          <Link href="/hr" className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}

export function EmployeeFormView({ id }: { id?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const employee = id ? data.employees.find((x) => x.id === id) : undefined;
  if (id && !employee) return <NotFoundCard what="employee" href="/hr" />;
  const leave = employee ? data.leaves.filter((l) => l.employee_id === employee.id).sort((a, b) => b.from.localeCompare(a.from)) : [];
  const hours = employee ? data.timeEntries.filter((t) => t.employee_id === employee.id).reduce((s, t) => s + t.hours, 0) : 0;

  return (
    <>
      <BackLink href="/hr">Employees</BackLink>
      <PageHeader title={employee ? employee.name : "Add employee"} description={employee ? `${employee.job_title} · ${employee.department}` : undefined} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <EmployeeForm employee={employee} action={saveEmployee.bind(null, id ?? null)} />
        </div>
        {employee && (
          <Card className="p-5">
            <h2 className="text-base font-semibold text-slate-900">Leave history</h2>
            <p className="mt-1 text-xs text-slate-500">{hours} hours logged on projects</p>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {leave.length === 0 && <li className="py-2 text-slate-500">No leave booked.</li>}
              {leave.map((l) => (
                <li key={l.id} className="flex items-center justify-between py-2">
                  <span>
                    {l.type}: {formatDate(l.from)} – {formatDate(l.to)}
                  </span>
                  <Badge tone={l.status}>{l.status}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}

/* ---------- Leave ---------- */

function LeaveForm({ employees }: { employees: Employee[] }) {
  const [state, formAction] = useActionState<FormState, FormData>(requestLeave, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <Card className="p-5">
      <h2 className="mb-4 text-base font-semibold text-slate-900">Request leave</h2>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <SavedNotice show={state.ok}>Request submitted for approval.</SavedNotice>
        <SelectField label="Employee" name="employee_id" placeholder="Select…" options={employees.map((x) => ({ value: x.id, label: x.name }))} defaultValue={v.employee_id} error={e.employee_id} />
        <SelectField label="Type" name="type" options={LEAVE_TYPES} defaultValue={v.type ?? "Annual"} error={e.type} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="From" name="from" type="date" defaultValue={v.from ?? toDateInput()} error={e.from} />
          <TextField label="To" name="to" type="date" defaultValue={v.to ?? toDateInput()} error={e.to} />
        </div>
        <TextAreaField label="Reason" name="reason" rows={2} maxLength={300} defaultValue={v.reason ?? ""} error={e.reason} placeholder="Optional" />
        <SubmitButton>Submit request</SubmitButton>
      </form>
    </Card>
  );
}

export function LeaveView({ status }: { status?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const filter = status && (LEAVE_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const name = new Map(data.employees.map((e) => [e.id, e.name]));
  const rows = data.leaves.filter((l) => !filter || l.status === filter).sort((a, b) => b.from.localeCompare(a.from));
  const pending = data.leaves.filter((l) => l.status === "pending").length;

  return (
    <>
      <PageHeader title="Leave" description={pending ? `${pending} request${pending === 1 ? "" : "s"} waiting for approval` : "No requests waiting."} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <StatusFilter path="/hr/leave" statuses={LEAVE_STATUSES} active={filter} />
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th>Type</Th>
                <Th>Dates</Th>
                <Th align="right">Days</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.length === 0 && <EmptyRow colSpan={6}>No leave requests.</EmptyRow>}
              {rows.map((l) => (
                <tr key={l.id}>
                  <Td>
                    <span className="font-medium text-slate-900">{name.get(l.employee_id) ?? "—"}</span>
                    {l.reason && <p className="text-xs whitespace-normal text-slate-400">{l.reason}</p>}
                  </Td>
                  <Td>{l.type}</Td>
                  <Td>
                    {formatDate(l.from)} – {formatDate(l.to)}
                  </Td>
                  <Td align="right">{daysInclusive(l.from, l.to)}</Td>
                  <Td>
                    <Badge tone={l.status}>{l.status}</Badge>
                  </Td>
                  <Td align="right">
                    {l.status === "pending" && (
                      <span className="inline-flex gap-1">
                        <ActionButton variant="primary" action={() => setLeaveStatus(l.id, "approved")}>
                          Approve
                        </ActionButton>
                        <ActionButton variant="danger" action={() => setLeaveStatus(l.id, "rejected")}>
                          Reject
                        </ActionButton>
                      </span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <LeaveForm employees={data.employees.filter((e) => e.active).sort((a, b) => a.name.localeCompare(b.name))} />
      </div>
    </>
  );
}

/* ---------- Payroll ---------- */

function PayrollForm({ defaultPeriod }: { defaultPeriod: string }) {
  const [state, formAction] = useFormAction(createPayrollRun);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-slate-900">Run payroll</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">Creates payslips for every active employee from their monthly salary.</p>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Month" name="period" type="month" defaultValue={v.period ?? defaultPeriod} error={e.period} />
          <TextField label="Tax withheld (%)" name="tax_rate" type="number" min={0} max={60} step="0.1" defaultValue={v.tax_rate ?? "12"} error={e.tax_rate} />
        </div>
        <SubmitButton>Create payroll</SubmitButton>
      </form>
    </Card>
  );
}

export function PayrollListView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const runs = [...data.payrollRuns].sort((a, b) => b.period.localeCompare(a.period));
  const sum = (r: (typeof runs)[number], k: "gross" | "net" | "tax") => r.payslips.reduce((s, p) => s + p[k], 0);
  return (
    <>
      <PageHeader title="Payroll" description="Monthly salary runs. Paying a run records the salary cost in Finance." />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table>
            <thead>
              <tr>
                <Th>Month</Th>
                <Th align="right">Staff</Th>
                <Th align="right">Gross</Th>
                <Th align="right">Net pay</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {runs.length === 0 && <EmptyRow colSpan={5}>No payroll runs yet.</EmptyRow>}
              {runs.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/hr/payroll/view/?id=${r.id}`} className="font-medium text-indigo-600 hover:underline">
                      {monthLabel(r.period)}
                    </Link>
                  </Td>
                  <Td align="right">{r.payslips.length}</Td>
                  <Td align="right">{formatMoney(sum(r, "gross"))}</Td>
                  <Td align="right" className="font-medium text-slate-900">
                    {formatMoney(sum(r, "net"))}
                  </Td>
                  <Td>
                    <Badge tone={r.status === "paid" ? "paid" : "draft"}>{r.status}</Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        <PayrollForm defaultPeriod={toDateInput().slice(0, 7)} />
      </div>
    </>
  );
}

export function PayrollDetailView({ id }: { id: number }) {
  const data = useErpData();
  const router = useRouter();
  if (!data) return <TableSkeleton />;
  const run = data.payrollRuns.find((r) => r.id === id);
  if (!run) return <NotFoundCard what="payroll run" href="/hr/payroll" />;
  const emp = new Map(data.employees.map((e) => [e.id, e]));
  const total = (k: "gross" | "tax" | "net") => run.payslips.reduce((s, p) => s + p[k], 0);

  return (
    <>
      <BackLink href="/hr/payroll">Payroll</BackLink>
      <PageHeader
        title={`Payroll · ${monthLabel(run.period)}`}
        description={run.status === "paid" ? `Paid on ${formatDate(run.paid_date!)} · recorded in Finance expenses` : `Draft · ${run.tax_rate}% tax withheld`}
        actions={
          run.status === "draft" && (
            <>
              <ActionButton variant="primary" confirmText={`Pay ${formatMoney(total("net"))} to ${run.payslips.length} staff and record the cost in Finance?`} action={() => payPayrollRun(id)}>
                Mark as paid
              </ActionButton>
              <ActionButton
                variant="danger"
                confirmText="Delete this draft payroll?"
                action={async () => {
                  const r = await deletePayrollRun(id);
                  if (r.ok) router.push("/hr/payroll");
                  return r;
                }}
              >
                Delete draft
              </ActionButton>
            </>
          )
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Gross salaries" value={formatMoney(total("gross"))} />
        <StatCard label="Tax withheld" value={formatMoney(total("tax"))} />
        <StatCard label="Net pay" value={formatMoney(total("net"))} />
      </div>
      <Table>
        <thead>
          <tr>
            <Th>Employee</Th>
            <Th>Department</Th>
            <Th align="right">Gross</Th>
            <Th align="right">Tax</Th>
            <Th align="right">Net pay</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {run.payslips.map((p) => {
            const e = emp.get(p.employee_id);
            return (
              <tr key={p.employee_id}>
                <Td>
                  {e ? (
                    <Link href={`/hr/employees/view/?id=${e.id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                      {e.name}
                    </Link>
                  ) : (
                    "Former employee"
                  )}
                </Td>
                <Td>{e?.department ?? "—"}</Td>
                <Td align="right">{formatMoney(p.gross)}</Td>
                <Td align="right">{formatMoney(p.tax)}</Td>
                <Td align="right" className="font-medium text-slate-900">
                  {formatMoney(p.net)}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </>
  );
}
