"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addTask, deleteTask, deleteTimeEntry, logTime, projectCost, saveProject, setTaskStatus } from "@/lib/project-actions";
import { formatDate, formatMoney, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { PROJECT_STATUSES, TASK_STATUSES, type ErpState, type FormState, type Project, type TaskStatus } from "@/lib/types";
import { ActionButton } from "../action-button";
import { FormError, SavedNotice, SelectField, SubmitButton, TextAreaField, TextField } from "../form-fields";
import { Badge, BackLink, Card, EmptyRow, LinkButton, NotFoundCard, PageHeader, StatusFilter, Table, TableSkeleton, Td, Th, buttonClass } from "../ui";

function Progress({ value, tone = "indigo" }: { value: number; tone?: "indigo" | "red" }) {
  return (
    <div className="h-2 w-full rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${tone === "red" ? "bg-red-500" : "bg-indigo-500"}`} style={{ width: `${Math.min(value, 1) * 100}%` }} />
    </div>
  );
}

function stats(data: ErpState, p: Project) {
  const tasks = data.tasks.filter((t) => t.project_id === p.id);
  const done = tasks.filter((t) => t.status === "done").length;
  const { hours, cost } = projectCost(data, p.id);
  return { tasks: tasks.length, done, hours, cost };
}

export function ProjectListView({ status }: { status?: string }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const filter = status && (PROJECT_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const customer = new Map(data.customers.map((c) => [c.id, c.name]));
  const today = toDateInput();
  const rows = data.projects.filter((p) => !filter || p.status === filter).sort((a, b) => (a.due_date ?? "9").localeCompare(b.due_date ?? "9"));

  return (
    <>
      <PageHeader title="Projects" description="Jobs, their tasks, time and budget." actions={<LinkButton href="/projects/new">New project</LinkButton>} />
      <StatusFilter path="/projects" statuses={PROJECT_STATUSES} active={filter} />
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {rows.length === 0 && <Card className="p-6 text-sm text-slate-500">No projects.</Card>}
        {rows.map((p) => {
          const s = stats(data, p);
          const over = p.budget > 0 && s.cost > p.budget;
          const late = p.status !== "completed" && p.due_date && p.due_date < today;
          return (
            <Link key={p.id} href={`/projects/view/?id=${p.id}`} className="block rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-300">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{p.name}</h2>
                <Badge tone={p.status}>{p.status}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {p.customer_id ? customer.get(p.customer_id) ?? "Customer" : "Internal"}
                {p.due_date && (
                  <span className={late ? "font-medium text-red-600" : ""}>
                    {" "}
                    · due {formatDate(p.due_date)}
                  </span>
                )}
              </p>
              <div className="mt-4 space-y-3 text-xs text-slate-600">
                <div>
                  <p className="mb-1 flex justify-between">
                    <span>Tasks</span>
                    <span>
                      {s.done}/{s.tasks} done
                    </span>
                  </p>
                  <Progress value={s.tasks ? s.done / s.tasks : 0} />
                </div>
                <div>
                  <p className="mb-1 flex justify-between">
                    <span>Labour cost vs budget</span>
                    <span className={over ? "font-medium text-red-600" : ""}>
                      {formatMoney(s.cost)} / {formatMoney(p.budget)}
                    </span>
                  </p>
                  <Progress value={p.budget ? s.cost / p.budget : 0} tone={over ? "red" : "indigo"} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

function ProjectForm({ project, data, action }: { project?: Project; data: ErpState; action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const val = (k: keyof Project, fallback = "") => v[k] ?? (project?.[k] != null ? String(project[k]) : fallback);
  return (
    <Card className="max-w-3xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Project name" name="name" maxLength={120} defaultValue={val("name")} error={e.name} />
          <SelectField
            label="Customer"
            name="customer_id"
            placeholder="Internal project"
            options={[...data.customers].sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.id, label: c.name }))}
            defaultValue={val("customer_id")}
            error={e.customer_id}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-4">
          <TextField label="Start" name="start_date" type="date" defaultValue={val("start_date", toDateInput())} error={e.start_date} />
          <TextField label="Due" name="due_date" type="date" defaultValue={val("due_date")} error={e.due_date} />
          <TextField label="Budget" name="budget" type="number" min={0} step="0.01" defaultValue={val("budget", "0")} error={e.budget} />
          <SelectField label="Status" name="status" options={PROJECT_STATUSES.map((s) => ({ value: s, label: s.replace("_", " ") }))} defaultValue={val("status", "active")} error={e.status} className="capitalize" />
        </div>
        <TextAreaField label="Description" name="description" maxLength={1000} defaultValue={val("description")} error={e.description} />
        <div className="flex gap-2 pt-2">
          <SubmitButton>{project ? "Save changes" : "Create project"}</SubmitButton>
          <Link href={project ? `/projects/view/?id=${project.id}` : "/projects"} className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}

export function ProjectFormView({ id }: { id?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const project = id ? data.projects.find((p) => p.id === id) : undefined;
  if (id && !project) return <NotFoundCard what="project" href="/projects" />;
  return (
    <>
      <BackLink href="/projects">Projects</BackLink>
      <PageHeader title={project ? `Edit ${project.name}` : "New project"} />
      <ProjectForm project={project} data={data} action={saveProject.bind(null, id ?? null)} />
    </>
  );
}

function TaskForm({ projectId, employees }: { projectId: number; employees: { id: number; name: string }[] }) {
  const [state, formAction] = useActionState<FormState, FormData>(addTask.bind(null, projectId), {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <form key={formKey(state)} action={formAction} className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end" noValidate>
      <div className="sm:col-span-4">
        <FormError message={state.error} />
      </div>
      <TextField label="New task" name="title" maxLength={160} defaultValue={v.title ?? ""} error={e.title} placeholder="What needs doing" />
      <SelectField label="Assignee" name="assignee_id" placeholder="Unassigned" options={employees.map((x) => ({ value: x.id, label: x.name }))} defaultValue={v.assignee_id} error={e.assignee_id} />
      <TextField label="Due" name="due_date" type="date" defaultValue={v.due_date ?? ""} error={e.due_date} />
      <SubmitButton pendingText="Adding…">Add</SubmitButton>
    </form>
  );
}

function TimeForm({ projectId, employees }: { projectId: number; employees: { id: number; name: string }[] }) {
  const [state, formAction] = useActionState<FormState, FormData>(logTime.bind(null, projectId), {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <Card className="p-5">
      <h2 className="mb-4 text-base font-semibold text-slate-900">Log time</h2>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <SavedNotice show={state.ok}>Time logged.</SavedNotice>
        <SelectField label="Who" name="employee_id" placeholder="Select…" options={employees.map((x) => ({ value: x.id, label: x.name }))} defaultValue={v.employee_id} error={e.employee_id} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Date" name="date" type="date" defaultValue={v.date ?? toDateInput()} error={e.date} />
          <TextField label="Hours" name="hours" type="number" min={0.25} max={24} step="0.25" defaultValue={v.hours ?? ""} error={e.hours} />
        </div>
        <TextField label="Note" name="note" maxLength={200} defaultValue={v.note ?? ""} error={e.note} placeholder="Optional" />
        <SubmitButton>Log time</SubmitButton>
      </form>
    </Card>
  );
}

const COLUMN: Record<TaskStatus, string> = { todo: "To do", doing: "In progress", done: "Done" };

export function ProjectDetailView({ id }: { id: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const project = data.projects.find((p) => p.id === id);
  if (!project) return <NotFoundCard what="project" href="/projects" />;
  const s = stats(data, project);
  const emp = new Map(data.employees.map((e) => [e.id, e]));
  const activeStaff = data.employees.filter((e) => e.active).sort((a, b) => a.name.localeCompare(b.name));
  const customer = project.customer_id ? data.customers.find((c) => c.id === project.customer_id) : undefined;
  const tasks = data.tasks.filter((t) => t.project_id === id);
  const time = data.timeEntries.filter((t) => t.project_id === id).sort((a, b) => b.date.localeCompare(a.date));
  const today = toDateInput();
  const over = project.budget > 0 && s.cost > project.budget;

  return (
    <>
      <BackLink href="/projects">Projects</BackLink>
      <PageHeader
        title={project.name}
        description={project.description ?? undefined}
        actions={
          <LinkButton href={`/projects/edit/?id=${id}`} variant="secondary">
            Edit project
          </LinkButton>
        }
      />
      <Card className="mb-6 grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Status", <Badge key="s" tone={project.status}>{project.status}</Badge>],
          ["Customer", customer ? <Link key="c" href={`/customers/edit/?id=${customer.id}`} className="hover:text-indigo-600">{customer.name}</Link> : "Internal"],
          ["Dates", `${formatDate(project.start_date)} → ${project.due_date ? formatDate(project.due_date) : "open"}`],
          ["Hours logged", `${s.hours}`],
          ["Labour cost / budget", <span key="b" className={over ? "font-medium text-red-600" : ""}>{formatMoney(s.cost)} / {formatMoney(project.budget)}</span>],
        ].map(([label, value]) => (
          <div key={label as string}>
            <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
            <div className="mt-1 text-sm text-slate-900">{value}</div>
          </div>
        ))}
      </Card>

      <h2 className="mb-3 text-base font-semibold text-slate-900">
        Tasks · {s.done}/{s.tasks} done
      </h2>
      <Card className="mb-6 p-4">
        <div className="grid gap-4 md:grid-cols-3">
          {TASK_STATUSES.map((col) => (
            <section key={col} aria-label={COLUMN[col]} className="rounded-lg bg-slate-50 p-3">
              <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {COLUMN[col]} ({tasks.filter((t) => t.status === col).length})
              </h3>
              <ul className="space-y-2">
                {tasks
                  .filter((t) => t.status === col)
                  .map((t) => {
                    const late = t.status !== "done" && t.due_date && t.due_date < today;
                    return (
                      <li key={t.id} className="rounded-md bg-white p-3 text-sm shadow-xs ring-1 ring-slate-200">
                        <p className={`font-medium ${t.status === "done" ? "text-slate-400 line-through" : "text-slate-800"}`}>{t.title}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {t.assignee_id ? emp.get(t.assignee_id)?.name ?? "—" : "Unassigned"}
                          {t.due_date && <span className={late ? "font-medium text-red-600" : ""}> · due {formatDate(t.due_date)}</span>}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {TASK_STATUSES.filter((x) => x !== t.status).map((x) => (
                            <ActionButton key={x} action={() => setTaskStatus(t.id, x)}>
                              → {COLUMN[x]}
                            </ActionButton>
                          ))}
                          <ActionButton variant="danger" confirmText="Delete this task?" action={() => deleteTask(t.id)}>
                            ✕
                          </ActionButton>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
        </div>
        <TaskForm projectId={id} employees={activeStaff} />
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Time log</h2>
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Who</Th>
                <Th>Note</Th>
                <Th align="right">Hours</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {time.length === 0 && <EmptyRow colSpan={5}>No time logged yet.</EmptyRow>}
              {time.map((t) => (
                <tr key={t.id}>
                  <Td>{formatDate(t.date)}</Td>
                  <Td>{emp.get(t.employee_id)?.name ?? "—"}</Td>
                  <Td className="whitespace-normal">{t.note ?? "—"}</Td>
                  <Td align="right" className="font-medium text-slate-900">
                    {t.hours}
                  </Td>
                  <Td align="right">
                    <ActionButton variant="danger" confirmText="Delete this time entry?" action={() => deleteTimeEntry(t.id)}>
                      Delete
                    </ActionButton>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <p className="mt-2 text-xs text-slate-400">Labour cost uses each person&apos;s monthly salary over 173 working hours.</p>
        </div>
        <TimeForm projectId={id} employees={activeStaff} />
      </div>
    </>
  );
}
