import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-br from-slate-50 via-indigo-50 to-slate-100 px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <Logo markClassName="size-10" textClassName="text-2xl" />
        </Link>
        <div className="rounded-xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-slate-500">Welcome back. Enter your details to continue.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          Demo credentials: <span className="font-mono font-medium text-slate-700">user</span> /{" "}
          <span className="font-mono font-medium text-slate-700">user</span>
        </p>
      </div>
    </div>
  );
}
