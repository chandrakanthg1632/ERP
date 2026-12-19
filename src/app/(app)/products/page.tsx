import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/ui";
import { UrlView } from "@/components/url-view";

export const metadata: Metadata = { title: "Products" };

// Values come from the query string, read in the browser (the site is a static export).
export default function Page() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <UrlView view="ProductListView" params={[{"prop": "q", "param": "q"}, {"prop": "low", "param": "low", "as": "flag"}]} />
    </Suspense>
  );
}
