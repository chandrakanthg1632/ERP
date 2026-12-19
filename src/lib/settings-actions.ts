"use client";

import { z } from "zod";
import { getState, nextId, setState } from "./store";
import { USER_ROLES, type FormState } from "./types";
import { checkbox, formValues, invalid, optionalEmail, optionalText, requiredText, wholeNumber } from "./validation";

const settingsSchema = z.object({
  company_name: requiredText(120, "Company name"),
  address: optionalText(255),
  email: optionalEmail,
  phone: optionalText(40),
  tax_id: optionalText(40),
  default_tax_rate: z.coerce.number({ error: "Tax rate must be a number" }).min(0, "Can't be negative").max(100, "Can't exceed 100%"),
  payment_terms_days: wholeNumber("Payment terms", 0).max(365, "At most 365 days"),
});

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  setState((s) => ({ ...s, settings: parsed.data }));
  return { ok: true };
}

const userSchema = z.object({
  name: requiredText(120, "Name"),
  username: requiredText(40, "Username")
    .transform((v) => v.toLowerCase())
    .refine((v) => /^[a-z0-9._-]+$/.test(v), "Use lowercase letters, numbers, dots, dashes or underscores"),
  email: optionalEmail,
  role: z.enum(USER_ROLES, { error: "Choose a role" }),
  active: checkbox,
});

export async function saveUser(id: number | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error, formData);
  const u = parsed.data;
  const s = getState();
  if (s.users.some((x) => x.username === u.username && x.id !== id)) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { username: [`"${u.username}" is taken`] }, values: formValues(formData) };
  }
  const admins = s.users.filter((x) => x.role === "admin" && x.active && x.id !== id).length;
  if (id && admins === 0 && (u.role !== "admin" || !u.active)) {
    return { error: "Keep at least one active admin.", values: formValues(formData) };
  }
  setState((st) =>
    id
      ? { ...st, users: st.users.map((x) => (x.id === id ? { ...x, ...u } : x)) }
      : { ...st, users: [...st.users, { id: nextId(st.users), ...u, created_at: new Date().toISOString() }] },
  );
  return { ok: true, href: "/settings/users" };
}

export async function deleteUser(id: number): Promise<FormState> {
  const s = getState();
  const user = s.users.find((x) => x.id === id);
  if (!user) return { error: "User not found." };
  if (user.role === "admin" && s.users.filter((x) => x.role === "admin" && x.active).length <= 1) return { error: "Keep at least one active admin." };
  setState((st) => ({ ...st, users: st.users.filter((x) => x.id !== id) }));
  return { ok: true };
}
