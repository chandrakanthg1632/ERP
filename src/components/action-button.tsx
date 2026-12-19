"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/lib/types";
import { buttonClass } from "./ui";

/** Runs a server action on click (optionally after a confirm prompt) and shows its error inline. */
export function ActionButton({
  action,
  children,
  confirmText,
  variant = "secondary",
}: {
  action: () => Promise<FormState>;
  children: React.ReactNode;
  confirmText?: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        className={`${buttonClass(variant)} px-2.5 py-1.5 text-xs`}
        onClick={() => {
          if (confirmText && !window.confirm(confirmText)) return;
          setError(undefined);
          startTransition(async () => {
            const result = await action();
            if (result?.error) setError(result.error);
          });
        }}
      >
        {pending ? "Working…" : children}
      </button>
      {error && <span className="max-w-56 text-right text-xs whitespace-normal text-red-600">{error}</span>}
    </span>
  );
}
