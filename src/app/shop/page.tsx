import { NaadePrototypeView } from "@/components/NaadePrototypeView";
import { getActiveProducts } from "@/lib/products";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NAADE — Shop the Collection",
  description:
    "Explore authentic handwoven Pochampally Ikat jackets, bandis, and bandhgalas.",
};

export default async function ShopPage() {
  const products = await getActiveProducts();
  return <NaadePrototypeView initialProducts={products} />;
}
