import type { Metadata } from "next";
import { ProductFormView } from "@/components/views/products";

export const metadata: Metadata = { title: "New product" };

export default function Page() {
  return <ProductFormView />;
}
