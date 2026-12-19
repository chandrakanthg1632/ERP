"use client";

import { z } from "zod";
import { getState, nextId, setState } from "./store";
import { ACTIVITY_TYPES, LEAD_SOURCES, LEAD_STAGES, type FormState, type LeadStage } from "./types";
import { invalid, money, optionalDate, optionalEmail, optionalText, requiredDate, requiredText } from "./validation";

const now = () => new Date().toISOString();

const leadSchema = z.object({
  name: requiredText(120, "Contact name"),
  company: requiredText(150, "Company"),
  email: optionalEmail,
  phone: optionalText(40),
  source: z.enum(LEAD_SOURCES, { error: "Choose a source" }),
  value: money("Estimated value"),
  owner: optionalText(80),
  next_follow_up: optionalDate,
  notes: optionalText(1000),
});

export async function saveLead(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = leadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const data = parsed.data;
  let leadId = id;
  setState((s) => {
    if (id) return { ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, ...data } : l)) };
    leadId = nextId(s.leads);
    return { ...s, leads: [...s.leads, { id: leadId, ...data, stage: "new", customer_id: null, created_at: now() }] };
  });
  return { ok: true, href: `/crm/leads/view/?id=${leadId}` };
}

export async function moveLead(id: number, stage: LeadStage): Promise<FormState> {
  if (!LEAD_STAGES.includes(stage)) return { error: "Unknown stage." };
  setState((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, stage } : l)) }));
  return { ok: true };
}

/** Creates a customer from the lead and marks the lead as won. */
export async function convertLead(id: number): Promise<FormState> {
  const lead = getState().leads.find((l) => l.id === id);
  if (!lead) return { error: "Lead not found." };
  if (lead.customer_id) return { error: "This lead is already a customer." };
  setState((s) => {
    const customerId = nextId(s.customers);
    const customer = { id: customerId, name: lead.company, email: lead.email, phone: lead.phone, address: null, created_at: now() };
    return {
      ...s,
      customers: [...s.customers, customer],
      leads: s.leads.map((l) => (l.id === id ? { ...l, stage: "won", customer_id: customerId } : l)),
      activities: [
        ...s.activities,
        { id: nextId(s.activities), lead_id: id, type: "note", date: now().slice(0, 10), summary: `Converted to customer ${lead.company}.`, created_at: now() },
      ],
    };
  });
  return { ok: true };
}

export async function deleteLead(id: number): Promise<FormState> {
  setState((s) => ({ ...s, leads: s.leads.filter((l) => l.id !== id), activities: s.activities.filter((a) => a.lead_id !== id) }));
  return { ok: true, href: "/crm" };
}

const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES, { error: "Choose a type" }),
  date: requiredDate,
  summary: requiredText(500, "Summary"),
});

export async function addActivity(leadId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = activitySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  setState((s) => ({ ...s, activities: [...s.activities, { id: nextId(s.activities), lead_id: leadId, ...parsed.data, created_at: now() }] }));
  return { ok: true };
}
