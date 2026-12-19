"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import type { FormState } from "./types";

/** useActionState plus navigation to `href` when the action succeeds. */
export function useFormAction(action: (prev: FormState, formData: FormData) => Promise<FormState>) {
  const router = useRouter();
  return useActionState(async (prev: FormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result.ok && result.href) router.push(result.href);
    return result;
  }, {});
}

const formKeys = new WeakMap<object, number>();
let lastFormKey = 0;

/**
 * Key for a <form> that changes after every submission. React 19 clears a form after its action runs,
 * which empties <select>s and controlled fields even when validation failed. Re-mounting the form with a
 * new key rebuilds every field from the values the user submitted (state.values) or from component state.
 */
export function formKey(state: object) {
  let k = formKeys.get(state);
  if (k === undefined) formKeys.set(state, (k = ++lastFormKey));
  return k;
}
