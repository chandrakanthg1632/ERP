"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        signOut();
        router.replace("/login");
      }}
      className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
        <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
      </svg>
      Sign out
    </button>
  );
}
