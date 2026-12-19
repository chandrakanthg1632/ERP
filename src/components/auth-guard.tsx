"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/lib/auth";
import { TableSkeleton } from "./ui";

/** Shows the app only to a signed-in user; otherwise sends them to the login page and back afterwards. */
export function AuthGuard({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (session === null) {
      const here = pathname + window.location.search;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [session, pathname, router]);

  if (!session) return <TableSkeleton />;
  return children;
}
