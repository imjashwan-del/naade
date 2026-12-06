import { NaadePrototypeView } from "@/components/NaadePrototypeView";
import { getActiveProducts } from "@/lib/products";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NAADE | Wear the Legacy — Contemporary Pochampally Ikat",
  description:
    "NAADE is premium contemporary menswear crafted from authentic Pochampally Ikat, handwoven in Telangana, India.",
};

export default async function HomePage() {
  const products = await getActiveProducts();
  return <NaadePrototypeView initialProducts={products} />;
}
