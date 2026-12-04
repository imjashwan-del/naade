import type { Product } from "@/db/schema";
import { getAllCatalogProducts } from "./product-store";
import { matchesCategoryTag } from "./categories";

export type ProductFilters = {
  category?: string;
  isNewArrival?: boolean;
  isFeatured?: boolean;
  search?: string;
};

export async function getActiveProducts(filters: ProductFilters = {}): Promise<Product[]> {
  const all = await getAllCatalogProducts();
  let result = all.filter((p) => p.isActive);

  if (filters.category) {
    result = result.filter((p) => matchesCategoryTag(p, filters.category!));
  }
  if (filters.isNewArrival) {
    result = result.filter((p) => p.isNewArrival);
  }
  if (filters.isFeatured) {
    result = result.filter((p) => p.isFeatured);
  }
  if (filters.search?.trim()) {
    const term = filters.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.name?.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term) ||
        p.clothName?.toLowerCase().includes(term) ||
        p.weaveType?.toLowerCase().includes(term) ||
        p.productCode?.toLowerCase().includes(term),
    );
  }

  return result;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await getAllCatalogProducts();
  return all.find((p) => p.slug === slug && p.isActive) ?? null;
}

export async function getProductById(id: number): Promise<Product | null> {
  const all = await getAllCatalogProducts();
  return all.find((p) => Number(p.id) === Number(id)) ?? null;
}
