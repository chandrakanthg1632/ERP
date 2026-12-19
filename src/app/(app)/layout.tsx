import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AuthGuard } from "@/components/auth-guard";
import { LogoutButton } from "@/components/logout-button";
import { LogoMark } from "@/components/logo";
import { MobileMenu } from "@/components/mobile-menu";
import { ResetDemoButton } from "@/components/reset-demo-button";
import { CompanyName, Sidebar } from "@/components/sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 z-20 border-b border-slate-200 print:hidden bg-white lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex h-14 items-center justify-between gap-2 px-2 lg:block lg:h-auto lg:px-0">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2 px-2 lg:px-6 lg:pt-5 lg:pb-1">
            <LogoMark className="size-8 shrink-0" />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="text-base font-bold tracking-tight text-slate-900">
                ERP
              </span>
              <CompanyName />
            </span>
          </Link>
          <MobileMenu />
        </div>
        <div className="hidden min-h-0 flex-1 lg:flex">
          <Sidebar />
        </div>
        <div className="hidden border-t border-slate-100 px-6 py-3 lg:block">
          <p className="mb-1 text-xs text-slate-400">Demo mode: data is saved in this browser.</p>
          <ResetDemoButton />
          <div className="mt-3">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <Suspense fallback={null}>
          <AuthGuard>{children}</AuthGuard>
        </Suspense>
      </main>
    </div>
  );
}
