import { z } from "zod";
import type { FormState } from "./types";

/** Optional text field: trims, empty string becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer`)
    .transform((v) => v || null);

export const requiredText = (max: number, label = "This field") =>
  z.string().trim().min(1, `${label} is required`).max(max, `Must be ${max} characters or fewer`);

export const optionalEmail = z
  .string()
  .trim()
  .max(150)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address")
  .transform((v) => v || null);

export const money = (label: string) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`)
    .max(9_999_999_999, `${label} is too large`);

export const wholeNumber = (label: string, min = 0) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`);

export const positiveId = z.coerce.number().int().positive();

/** Plain string snapshot of the submitted form, so inputs keep their values after an error. */
export function formValues(formData: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  }
  return values;
}

export function invalid(error: z.ZodError, formData: FormData): FormState {
  return {
    error: "Please fix the highlighted fields.",
    fieldErrors: z.flattenError(error).fieldErrors as FormState["fieldErrors"],
    values: formValues(formData),
  };
}

/** Optional YYYY-MM-DD date: empty becomes null. */
export const optionalDate = z
  .string()
  .trim()
  .transform((v) => v || null)
  .pipe(z.union([z.iso.date("Enter a valid date"), z.null()]));

export const requiredDate = z.iso.date("Enter a valid date");

/** Optional numeric id from a <select>: empty becomes null. */
export const optionalId = z
  .string()
  .transform((v) => (v ? Number(v) : null))
  .pipe(z.number().int().positive().nullable());

/** Checkbox: present means true. */
export const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "1" || v === "true");
