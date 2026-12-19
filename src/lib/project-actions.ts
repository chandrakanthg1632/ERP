"use client";

import { z } from "zod";
import { getState, nextId, setState } from "./store";
import { PROJECT_STATUSES, TASK_STATUSES, type Employee, type ErpState, type FormState, type TaskStatus } from "./types";
import { formValues, invalid, money, optionalDate, optionalId, optionalText, requiredDate, requiredText } from "./validation";

const now = () => new Date().toISOString();

/** Hourly cost of an employee: monthly salary over ~173 working hours. */
export const hourlyRate = (e: Pick<Employee, "salary"> | undefined) => (e ? (e.salary * 12) / 2080 : 0);

export function projectCost(s: Pick<ErpState, "timeEntries" | "employees">, projectId: number) {
  const emp = new Map(s.employees.map((e) => [e.id, e]));
  const entries = s.timeEntries.filter((t) => t.project_id === projectId);
  return {
    hours: entries.reduce((t, e) => t + e.hours, 0),
    cost: entries.reduce((t, e) => t + e.hours * hourlyRate(emp.get(e.employee_id)), 0),
  };
}

const projectSchema = z
  .object({
    name: requiredText(120, "Name"),
    customer_id: optionalId,
    start_date: requiredDate,
    due_date: optionalDate,
    budget: money("Budget"),
    status: z.enum(PROJECT_STATUSES, { error: "Choose a status" }),
    description: optionalText(1000),
  })
  .refine((v) => !v.due_date || v.due_date >= v.start_date, { path: ["due_date"], message: "Due date can't be before the start" });

export async function saveProject(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const data = parsed.data;
  let projectId = id;
  setState((s) => {
    if (id) return { ...s, projects: s.projects.map((p) => (p.id === id ? { ...p, ...data } : p)) };
    projectId = nextId(s.projects);
    return { ...s, projects: [...s.projects, { id: projectId, ...data, created_at: now() }] };
  });
  return { ok: true, href: `/projects/view/?id=${projectId}` };
}

const taskSchema = z.object({
  title: requiredText(160, "Task"),
  assignee_id: optionalId,
  due_date: optionalDate,
});

export async function addTask(projectId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  setState((s) => ({ ...s, tasks: [...s.tasks, { id: nextId(s.tasks), project_id: projectId, ...parsed.data, status: "todo", created_at: now() }] }));
  return { ok: true };
}

export async function setTaskStatus(id: number, status: TaskStatus): Promise<FormState> {
  if (!TASK_STATUSES.includes(status)) return { error: "Unknown status." };
  setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)) }));
  return { ok: true };
}

export async function deleteTask(id: number): Promise<FormState> {
  setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
  return { ok: true };
}

const timeSchema = z.object({
  employee_id: z.coerce.number({ error: "Choose who worked" }).int().positive("Choose who worked"),
  date: requiredDate,
  hours: z.coerce.number({ error: "Hours must be a number" }).min(0.25, "At least 0.25 hours").max(24, "At most 24 hours"),
  note: optionalText(200),
});

export async function logTime(projectId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = timeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  if (!getState().employees.some((e) => e.id === parsed.data.employee_id)) return { error: "That employee no longer exists.", values: formValues(formData) };
  setState((s) => ({ ...s, timeEntries: [...s.timeEntries, { id: nextId(s.timeEntries), project_id: projectId, ...parsed.data, created_at: now() }] }));
  return { ok: true };
}

export async function deleteTimeEntry(id: number): Promise<FormState> {
  setState((s) => ({ ...s, timeEntries: s.timeEntries.filter((t) => t.id !== id) }));
  return { ok: true };
}
