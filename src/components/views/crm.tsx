"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { addActivity, convertLead, deleteLead, moveLead, saveLead } from "@/lib/crm-actions";
import { formatDate, formatMoney, toDateInput } from "@/lib/format";
import { useErpData } from "@/lib/store";
import { useFormAction, formKey } from "@/lib/use-form-action";
import { ACTIVITY_TYPES, LEAD_SOURCES, LEAD_STAGES, type FormState, type Lead, type LeadStage } from "@/lib/types";
import { ActionButton } from "../action-button";
import { FormError, SavedNotice, SelectField, SubmitButton, TextAreaField, TextField } from "../form-fields";
import { Badge, BackLink, Card, LinkButton, NotFoundCard, PageHeader, StatCard, TableSkeleton, buttonClass } from "../ui";

const OPEN: LeadStage[] = ["new", "contacted", "qualified", "proposal"];
const STAGE_LABEL: Record<LeadStage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

function FollowUp({ date, today }: { date: string | null; today: string }) {
  if (!date) return null;
  const late = date < today;
  const due = date === today;
  return (
    <span className={`text-xs ${late ? "font-medium text-red-600" : due ? "font-medium text-amber-600" : "text-slate-500"}`}>
      {late ? "Overdue: " : due ? "Today: " : "Follow up "}
      {formatDate(date)}
    </span>
  );
}

export function CrmPipelineView() {
  const data = useErpData();
  if (!data) return <TableSkeleton />;
  const today = toDateInput();
  const { leads } = data;
  const open = leads.filter((l) => OPEN.includes(l.stage));
  const won = leads.filter((l) => l.stage === "won");
  const closed = won.length + leads.filter((l) => l.stage === "lost").length;
  const due = open.filter((l) => l.next_follow_up && l.next_follow_up <= today).length;

  return (
    <>
      <PageHeader title="CRM pipeline" description="Track leads from first contact to new customer." actions={<LinkButton href="/crm/leads/new">New lead</LinkButton>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Open pipeline" value={formatMoney(open.reduce((s, l) => s + l.value, 0))} hint={`${open.length} open lead${open.length === 1 ? "" : "s"}`} />
        <StatCard label="Won" value={formatMoney(won.reduce((s, l) => s + l.value, 0))} hint={`${won.length} deal${won.length === 1 ? "" : "s"}`} />
        <StatCard label="Win rate" value={closed ? `${Math.round((won.length / closed) * 100)}%` : "—"} hint="Won ÷ (won + lost)" />
        <StatCard label="Follow-ups due" value={String(due)} hint="Today or overdue" tone={due ? "warning" : "default"} />
      </div>
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {LEAD_STAGES.map((stage) => {
          const rows = leads.filter((l) => l.stage === stage).sort((a, b) => b.value - a.value);
          return (
            <section key={stage} aria-label={STAGE_LABEL[stage]} className="flex flex-col rounded-xl bg-slate-100/70 p-3">
              <header className="mb-3 flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-slate-700">{STAGE_LABEL[stage]}</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {rows.length} · {formatMoney(rows.reduce((s, l) => s + l.value, 0))}
                </span>
              </header>
              <ul className="space-y-2">
                {rows.length === 0 && <li className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-xs text-slate-400">No leads</li>}
                {rows.map((l) => (
                  <li key={l.id}>
                    <Link href={`/crm/leads/view/?id=${l.id}`} className="block rounded-lg bg-white p-3 shadow-xs ring-1 ring-slate-200 transition hover:ring-indigo-300">
                      <p className="text-sm font-medium text-slate-900">{l.company}</p>
                      <p className="text-xs text-slate-500">{l.name}</p>
                      <p className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 tabular-nums">{formatMoney(l.value)}</span>
                        {l.owner && <span className="text-slate-400">{l.owner}</span>}
                      </p>
                      {OPEN.includes(l.stage) && (
                        <p className="mt-1">
                          <FollowUp date={l.next_follow_up} today={today} />
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

function LeadForm({ lead, action }: { lead?: Lead; action: (prev: FormState, fd: FormData) => Promise<FormState> }) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const val = (k: keyof Lead) => v[k] ?? (lead?.[k] != null ? String(lead[k]) : "");
  return (
    <Card className="max-w-3xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Company" name="company" maxLength={150} defaultValue={val("company")} error={e.company} />
          <TextField label="Contact name" name="name" maxLength={120} defaultValue={val("name")} error={e.name} />
          <TextField label="Email" name="email" type="email" defaultValue={val("email")} error={e.email} />
          <TextField label="Phone" name="phone" type="tel" defaultValue={val("phone")} error={e.phone} />
        </div>
        <div className="grid gap-5 sm:grid-cols-4">
          <SelectField label="Source" name="source" options={LEAD_SOURCES} defaultValue={val("source") || "Website"} error={e.source} />
          <TextField label="Estimated value" name="value" type="number" min={0} step="0.01" defaultValue={val("value") || "0"} error={e.value} />
          <TextField label="Owner" name="owner" maxLength={80} placeholder="Sales person" defaultValue={val("owner")} error={e.owner} />
          <TextField label="Next follow-up" name="next_follow_up" type="date" defaultValue={val("next_follow_up")} error={e.next_follow_up} />
        </div>
        <TextAreaField label="Notes" name="notes" maxLength={1000} defaultValue={val("notes")} error={e.notes} />
        <div className="flex gap-2 pt-2">
          <SubmitButton>{lead ? "Save changes" : "Create lead"}</SubmitButton>
          <Link href={lead ? `/crm/leads/view/?id=${lead.id}` : "/crm"} className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}

export function LeadFormView({ id }: { id?: number }) {
  const data = useErpData();
  if (!data) return <TableSkeleton rows={4} />;
  const lead = id ? data.leads.find((l) => l.id === id) : undefined;
  if (id && !lead) return <NotFoundCard what="lead" href="/crm" />;
  return (
    <>
      <BackLink href="/crm">CRM pipeline</BackLink>
      <PageHeader title={lead ? `Edit ${lead.company}` : "New lead"} />
      <LeadForm lead={lead} action={saveLead.bind(null, id ?? null)} />
    </>
  );
}

function ActivityForm({ leadId }: { leadId: number }) {
  const [state, formAction] = useActionState<FormState, FormData>(addActivity.bind(null, leadId), {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <Card className="p-5">
      <h2 className="mb-4 text-base font-semibold text-slate-900">Log activity</h2>
      <form key={formKey(state)} action={formAction} className="space-y-4" noValidate>
        <FormError message={state.error} />
        <SavedNotice show={state.ok}>Activity logged.</SavedNotice>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Type" name="type" options={ACTIVITY_TYPES} defaultValue={v.type ?? "call"} error={e.type} className="capitalize" />
          <TextField label="Date" name="date" type="date" defaultValue={v.date ?? toDateInput()} error={e.date} />
        </div>
        <TextAreaField label="Summary" name="summary" maxLength={500} defaultValue={v.summary ?? ""} error={e.summary} placeholder="What happened, what's next" />
        <SubmitButton>Add to timeline</SubmitButton>
      </form>
    </Card>
  );
}

const ACTIVITY_ICON: Record<string, string> = { call: "📞", email: "✉️", meeting: "🤝", note: "📝" };

export function LeadDetailView({ id }: { id: number }) {
  const data = useErpData();
  const router = useRouter();
  if (!data) return <TableSkeleton />;
  const lead = data.leads.find((l) => l.id === id);
  if (!lead) return <NotFoundCard what="lead" href="/crm" />;
  const today = toDateInput();
  const activities = data.activities.filter((a) => a.lead_id === id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const idx = OPEN.indexOf(lead.stage);
  const nextStage = idx >= 0 && idx < OPEN.length - 1 ? OPEN[idx + 1] : null;
  const customer = lead.customer_id ? data.customers.find((c) => c.id === lead.customer_id) : undefined;

  return (
    <>
      <BackLink href="/crm">CRM pipeline</BackLink>
      <PageHeader
        title={lead.company}
        description={`${lead.name} · added ${formatDate(lead.created_at)}`}
        actions={
          <>
            {nextStage && (
              <ActionButton variant="primary" action={() => moveLead(id, nextStage)}>
                Move to {STAGE_LABEL[nextStage]}
              </ActionButton>
            )}
            {!lead.customer_id && lead.stage !== "lost" && (
              <ActionButton variant="primary" confirmText={`Create a customer record for ${lead.company} and mark this lead as won?`} action={() => convertLead(id)}>
                Convert to customer
              </ActionButton>
            )}
            {OPEN.includes(lead.stage) && (
              <ActionButton variant="danger" action={() => moveLead(id, "lost")}>
                Mark lost
              </ActionButton>
            )}
            {lead.stage === "lost" && <ActionButton action={() => moveLead(id, "new")}>Reopen</ActionButton>}
            <LinkButton href={`/crm/leads/edit/?id=${id}`} variant="secondary" className="px-2.5 py-1.5 text-xs">
              Edit
            </LinkButton>
            <ActionButton
              variant="danger"
              confirmText="Delete this lead and its activity history?"
              action={async () => {
                const r = await deleteLead(id);
                if (r.ok) router.push("/crm");
                return r;
              }}
            >
              Delete
            </ActionButton>
          </>
        }
      />

      <Card className="mb-6 grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Stage", <Badge key="s" tone={lead.stage}>{STAGE_LABEL[lead.stage]}</Badge>],
          ["Estimated value", formatMoney(lead.value)],
          ["Source", lead.source],
          ["Owner", lead.owner ?? "—"],
          ["Email", lead.email ? <a key="e" href={`mailto:${lead.email}`} className="hover:text-indigo-600">{lead.email}</a> : "—"],
          ["Phone", lead.phone ?? "—"],
          ["Next follow-up", lead.next_follow_up ? <FollowUp key="f" date={lead.next_follow_up} today={today} /> : "—"],
          [
            "Customer",
            customer ? (
              <Link key="c" href={`/customers/edit/?id=${customer.id}`} className="font-medium text-indigo-600 hover:underline">
                {customer.name}
              </Link>
            ) : (
              "Not yet"
            ),
          ],
        ].map(([label, value]) => (
          <div key={label as string}>
            <p className="text-xs font-medium text-slate-500 uppercase">{label}</p>
            <div className="mt-1 text-sm text-slate-900">{value}</div>
          </div>
        ))}
        {lead.notes && (
          <div className="sm:col-span-2 lg:col-span-4">
            <p className="text-xs font-medium text-slate-500 uppercase">Notes</p>
            <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{lead.notes}</p>
          </div>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Activity</h2>
          <Card className="p-5">
            {activities.length === 0 ? (
              <p className="text-sm text-slate-500">No activity yet. Log your first call or email.</p>
            ) : (
              <ol className="relative space-y-5 border-l border-slate-200 pl-6">
                {activities.map((a) => (
                  <li key={a.id}>
                    <span className="absolute -left-3 grid size-6 place-items-center rounded-full bg-white text-xs ring-1 ring-slate-200" aria-hidden="true">
                      {ACTIVITY_ICON[a.type]}
                    </span>
                    <p className="text-xs text-slate-500">
                      <span className="font-medium text-slate-700 capitalize">{a.type}</span> · {formatDate(a.date)}
                    </p>
                    <p className="mt-0.5 text-sm text-slate-800">{a.summary}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
        <ActivityForm leadId={id} />
      </div>
    </>
  );
}
