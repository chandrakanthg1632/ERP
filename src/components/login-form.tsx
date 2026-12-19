"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { safeNext, signIn, useSession } from "@/lib/auth";
import { FormError, TextField } from "./form-fields";
import { buttonClass } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useSession();
  const [error, setError] = useState<string>();
  const [username, setUsername] = useState("");

  // Already signed in: go straight on.
  useEffect(() => {
    if (session) router.replace(next);
  }, [session, next, router]);

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const u = String(fd.get("username") ?? "");
        setUsername(u);
        if (signIn(u, String(fd.get("password") ?? ""))) router.replace(next);
        else setError("Invalid username or password.");
      }}
    >
      <FormError message={error} />
      <TextField label="Username" name="username" autoComplete="username" defaultValue={username} required autoFocus />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      <button type="submit" className={`${buttonClass("primary")} w-full`}>
        Sign in
      </button>
    </form>
  );
}
