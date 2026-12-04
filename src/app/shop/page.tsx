import { NaadePrototypeView } from "@/components/NaadePrototypeView";
import { getActiveProducts } from "@/lib/products";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NAADE — Shop Ikat Handloom Fashion",
  description:
    "Explore authentic handwoven Pochampally Ikat Silk Sarees, Cotton Sarees, Cotton Blend Sarees, and Women Dresses.",
};

export default async function ShopPage() {
  const products = await getActiveProducts();
  return <NaadePrototypeView initialProducts={products} />;
}
