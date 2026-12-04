export const STORE_CATEGORY_OPTIONS = [
  { value: "Silk Sarees", label: "Silk Sarees" },
  { value: "Cotton Sarees", label: "Cotton Sarees" },
  { value: "Cotton Blend Sarees", label: "Cotton Blend Sarees" },
  { value: "Women Dresses", label: "Women Dresses" },
  { value: "jacket", label: "Ikat Jackets" },
  { value: "shirt", label: "Ikat Shirts" },
] as const;

export const STORE_FILTER_TAGS = [
  "All",
  "Silk Sarees",
  "Cotton Sarees",
  "Cotton Blend Sarees",
  "Women Dresses",
  "Heritage Collection",
  "New Arrivals",
] as const;

export const DEFAULT_CATEGORY = "Silk Sarees";

export function isSareeCategory(category?: string | null): boolean {
  const c = (category || "").toLowerCase();
  return c.includes("saree");
}

export function formatCategoryLabel(category?: string | null): string {
  if (!category) return "Ikat Handloom";
  const lower = category.trim().toLowerCase();
  if (lower === "jacket" || lower === "jackets" || lower === "ikat jackets") {
    return "Ikat Jackets";
  }
  if (lower === "shirt" || lower === "shirts" || lower === "ikat shirts") {
    return "Ikat Shirts";
  }
  if (lower === "silk-sarees" || lower === "silk sarees" || lower === "silk saree") {
    return "Silk Sarees";
  }
  if (lower === "cotton-sarees" || lower === "cotton sarees" || lower === "cotton saree") {
    return "Cotton Sarees";
  }
  if (
    lower === "cotton-blend-sarees" ||
    lower === "cotton blend sarees" ||
    lower === "cotton blend saree"
  ) {
    return "Cotton Blend Sarees";
  }
  if (lower === "women-dresses" || lower === "women dresses" || lower === "women dress") {
    return "Women Dresses";
  }
  return category;
}

export function matchesCategoryTag(
  product: {
    category?: string | null;
    isNewArrival?: boolean | null;
    isFeatured?: boolean | null;
    name?: string | null;
    clothName?: string | null;
  },
  selectedTag: string,
): boolean {
  if (!selectedTag || selectedTag === "All") return true;
  if (selectedTag === "New Arrivals") return Boolean(product.isNewArrival);
  if (selectedTag === "Heritage Collection") return Boolean(product.isFeatured);

  const normalizedSelected = formatCategoryLabel(selectedTag).toLowerCase();
  const normalizedProductCat = formatCategoryLabel(product.category).toLowerCase();
  const rawCat = (product.category || "").trim().toLowerCase();

  if (normalizedProductCat === normalizedSelected || rawCat === selectedTag.trim().toLowerCase()) {
    return true;
  }

  // Soft match by name/cloth if legacy products are labeled similarly
  if (normalizedSelected === "cotton blend sarees") {
    return rawCat.includes("blend") && rawCat.includes("saree");
  }
  if (normalizedSelected === "silk sarees") {
    return rawCat.includes("silk") && rawCat.includes("saree");
  }
  if (normalizedSelected === "cotton sarees") {
    return rawCat.includes("cotton") && !rawCat.includes("blend") && rawCat.includes("saree");
  }
  if (normalizedSelected === "women dresses") {
    return rawCat.includes("dress");
  }
  return false;
}
