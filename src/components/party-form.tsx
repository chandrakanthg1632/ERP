"use client";

import Link from "next/link";
import { useFormAction, formKey } from "@/lib/use-form-action";
import type { FormState, Party } from "@/lib/types";
import { FormError, SubmitButton, TextField } from "./form-fields";
import { Card, buttonClass } from "./ui";

export function PartyForm({
  action,
  party,
  cancelHref,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  party?: Party | null;
  cancelHref: string;
}) {
  const [state, formAction] = useFormAction(action);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};

  return (
    <Card className="max-w-2xl p-6">
      <form key={formKey(state)} action={formAction} className="space-y-5" noValidate>
        <FormError message={state.error} />
        <TextField label="Name" name="name" required maxLength={150} defaultValue={v.name ?? party?.name ?? ""} error={e.name} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Email" name="email" type="email" maxLength={150} defaultValue={v.email ?? party?.email ?? ""} error={e.email} />
          <TextField label="Phone" name="phone" type="tel" maxLength={40} defaultValue={v.phone ?? party?.phone ?? ""} error={e.phone} />
        </div>
        <TextField label="Address" name="address" maxLength={255} defaultValue={v.address ?? party?.address ?? ""} error={e.address} />
        <div className="flex gap-2 pt-2">
          <SubmitButton>{party ? "Save changes" : "Create"}</SubmitButton>
          <Link href={cancelHref} className={buttonClass("secondary")}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}
