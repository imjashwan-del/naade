import { NaadePrototypeView } from "@/components/NaadePrototypeView";
import { getActiveProducts } from "@/lib/products";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NAADE | Wear the Legacy — Pochampally Ikat Handloom Fashion",
  description:
    "NAADE is authentic Pochampally Ikat handloom fashion crafted in Telangana, India — featuring Silk Sarees, Cotton Sarees, Cotton Blend Sarees, and Women Dresses.",
};

export default async function HomePage() {
  const products = await getActiveProducts();
  return <NaadePrototypeView initialProducts={products} />;
}
