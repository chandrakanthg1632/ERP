"use client";

import { z } from "zod";
import { round2 } from "./finance";
import { getState, nextId, setState } from "./store";
import { DEPARTMENTS, LEAVE_TYPES, type FormState, type LeaveStatus } from "./types";
import { checkbox, formValues, invalid, money, optionalEmail, optionalText, requiredDate, requiredText } from "./validation";

const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);

const employeeSchema = z.object({
  name: requiredText(120, "Name"),
  email: optionalEmail,
  phone: optionalText(40),
  department: z.enum(DEPARTMENTS, { error: "Choose a department" }),
  job_title: requiredText(80, "Job title"),
  join_date: requiredDate,
  salary: money("Monthly salary"),
  active: checkbox,
});

export async function saveEmployee(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = employeeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const data = parsed.data;
  setState((s) =>
    id
      ? { ...s, employees: s.employees.map((e) => (e.id === id ? { ...e, ...data } : e)) }
      : { ...s, employees: [...s.employees, { id: nextId(s.employees), ...data, created_at: now() }] },
  );
  return { ok: true, href: "/hr" };
}

const leaveSchema = z
  .object({
    employee_id: z.coerce.number({ error: "Choose an employee" }).int().positive("Choose an employee"),
    type: z.enum(LEAVE_TYPES, { error: "Choose a leave type" }),
    from: requiredDate,
    to: requiredDate,
    reason: optionalText(300),
  })
  .refine((v) => v.to >= v.from, { path: ["to"], message: "End date can't be before the start date" });

export async function requestLeave(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = leaveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const l = parsed.data;
  const overlap = getState().leaves.some(
    (x) => x.employee_id === l.employee_id && x.status !== "rejected" && x.from <= l.to && l.from <= x.to,
  );
  if (overlap) return { error: "This employee already has leave booked in those dates.", values: formValues(formData) };
  setState((s) => ({ ...s, leaves: [...s.leaves, { id: nextId(s.leaves), ...l, status: "pending", created_at: now() }] }));
  return { ok: true };
}

export async function setLeaveStatus(id: number, status: LeaveStatus): Promise<FormState> {
  setState((s) => ({ ...s, leaves: s.leaves.map((l) => (l.id === id ? { ...l, status } : l)) }));
  return { ok: true };
}

const payrollSchema = z.object({
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month"),
  tax_rate: z.coerce.number({ error: "Tax rate must be a number" }).min(0, "Can't be negative").max(60, "That's too high"),
});

export async function createPayrollRun(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = payrollSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const { period, tax_rate } = parsed.data;
  const s = getState();
  if (s.payrollRuns.some((r) => r.period === period)) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { period: ["Payroll for this month already exists"] }, values: formValues(formData) };
  }
  const staff = s.employees.filter((e) => e.active);
  if (staff.length === 0) return { error: "There are no active employees to pay.", values: formValues(formData) };
  const id = nextId(s.payrollRuns);
  const payslips = staff.map((e) => {
    const tax = round2((e.salary * tax_rate) / 100);
    return { employee_id: e.id, gross: e.salary, tax, net: round2(e.salary - tax) };
  });
  setState((st) => ({
    ...st,
    payrollRuns: [...st.payrollRuns, { id, period, tax_rate, status: "draft", paid_date: null, expense_id: null, payslips, created_at: now() }],
  }));
  return { ok: true, href: `/hr/payroll/view/?id=${id}` };
}

/** Marks the run paid and records the gross salary cost as a Finance expense. */
export async function payPayrollRun(id: number): Promise<FormState> {
  const run = getState().payrollRuns.find((r) => r.id === id);
  if (!run) return { error: "Payroll run not found." };
  if (run.status === "paid") return { error: "Already paid." };
  const gross = round2(run.payslips.reduce((t, p) => t + p.gross, 0));
  setState((s) => {
    const expenseId = nextId(s.expenses);
    return {
      ...s,
      expenses: [
        ...s.expenses,
        { id: expenseId, date: today(), category: "Salaries", description: `Payroll ${run.period} (${run.payslips.length} staff)`, amount: gross, method: "bank", created_at: now() },
      ],
      payrollRuns: s.payrollRuns.map((r) => (r.id === id ? { ...r, status: "paid", paid_date: today(), expense_id: expenseId } : r)),
    };
  });
  return { ok: true };
}

export async function deletePayrollRun(id: number): Promise<FormState> {
  const run = getState().payrollRuns.find((r) => r.id === id);
  if (run?.status === "paid") return { error: "Paid payroll can't be deleted." };
  setState((s) => ({ ...s, payrollRuns: s.payrollRuns.filter((r) => r.id !== id) }));
  return { ok: true, href: "/hr/payroll" };
}
