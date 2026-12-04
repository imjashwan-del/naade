import { getStore } from "@netlify/blobs";
import type { Product } from "@/db/schema";
import { products } from "@/db/schema";
import { db } from "@/db";
import { asc, desc, eq } from "drizzle-orm";
import { FALLBACK_PRODUCTS } from "./fallback-products";

const STORE_NAME = "store-catalog";
const BLOB_KEY = "products";

// Initial seed products with positive unique IDs
const INITIAL_PRODUCTS: Product[] = FALLBACK_PRODUCTS.map((p, idx) => ({
  ...p,
  id: Math.abs(p.id) || idx + 1,
}));

function isNetlifyBlobsAvailable(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.SITE_ID,
  );
}

export async function getAllCatalogProducts(): Promise<Product[]> {
  // 1. Try reading from active database (PGlite / PostgreSQL)
  try {
    const dbProducts = await db
      .select()
      .from(products)
      .orderBy(asc(products.sortOrder), desc(products.createdAt));

    if (Array.isArray(dbProducts) && dbProducts.length > 0) {
      return dbProducts;
    }
  } catch {
    // Database read fallback
  }

  // 2. Try Netlify Blobs if configured
  if (isNetlifyBlobsAvailable()) {
    try {
      const store = getStore(STORE_NAME);
      const data = (await store.get(BLOB_KEY, { type: "json" })) as Product[] | null;
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch {
      // Blobs not configured or failed
    }
  }

  // 3. Fallback to built-in catalog
  return INITIAL_PRODUCTS;
}

export async function saveCatalogProduct(newProduct: Partial<Product>): Promise<Product> {
  const nextId = Date.now();
  const galleryImages = Array.isArray(newProduct.galleryImages)
    ? newProduct.galleryImages
    : [];
  const images =
    Array.isArray(newProduct.images) && newProduct.images.length > 0
      ? newProduct.images
      : galleryImages;

  const fullProduct: Product = {
    id: nextId,
    name: newProduct.name || "Contemporary Ikat Creation",
    slug: newProduct.slug || `naade-${Date.now().toString(36)}`,
    category: newProduct.category || "jacket",
    description: newProduct.description || "Authentic handwoven Pochampally Ikat creation.",
    price: Number(newProduct.price) || 0,
    productCode: newProduct.productCode || `NAADE-${Math.floor(1000 + Math.random() * 9000)}`,
    clothName: newProduct.clothName || "Pochampally Ikat",
    weaveType: newProduct.weaveType || "Traditional Double Ikat",
    colourStory: newProduct.colourStory || "Natural Heritage Dyes",
    craftStory: newProduct.craftStory || "Handcrafted by master artisans in Telangana.",
    mainImageUrl: newProduct.mainImageUrl || galleryImages[0] || "/images/hero.jpg",
    galleryImages,
    images,
    productVideoUrl: newProduct.productVideoUrl ?? null,
    availableSizes:
      Array.isArray(newProduct.availableSizes) && newProduct.availableSizes.length > 0
        ? newProduct.availableSizes
        : ["S", "M", "L", "XL"],
    customMeasurementsEnabled: Boolean(newProduct.customMeasurementsEnabled),
    inventoryQuantity:
      newProduct.inventoryQuantity !== undefined &&
      newProduct.inventoryQuantity !== null &&
      !Number.isNaN(Number(newProduct.inventoryQuantity))
        ? Math.max(0, Number(newProduct.inventoryQuantity))
        : 10,
    isActive: newProduct.isActive !== false,
    isFeatured: Boolean(newProduct.isFeatured),
    isNewArrival: newProduct.isNewArrival !== false,
    sortOrder: Number(newProduct.sortOrder) || 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Persist to DB (retry with unique slug suffix on collision)
  try {
    const insertValues = { ...fullProduct } as Record<string, unknown>;
    delete insertValues.id;

    try {
      const [inserted] = await db
        .insert(products)
        .values(insertValues as typeof products.$inferInsert)
        .returning();
      if (inserted) {
        return inserted;
      }
    } catch (firstErr) {
      const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      if (msg.toLowerCase().includes("unique") || msg.includes("23505")) {
        const uniqueSuffix = Date.now().toString(36).slice(-5);
        insertValues.slug = `${fullProduct.slug}-${uniqueSuffix}`;
        const [retried] = await db
          .insert(products)
          .values(insertValues as typeof products.$inferInsert)
          .returning();
        if (retried) {
          return retried;
        }
      } else {
        throw firstErr;
      }
    }
  } catch (dbErr) {
    console.warn("Could not insert product into DB:", dbErr);
  }

  // Persist to Netlify Blobs only when running in Netlify Blobs environment
  if (isNetlifyBlobsAvailable()) {
    try {
      const store = getStore(STORE_NAME);
      const current = await getAllCatalogProducts();
      await store.setJSON(BLOB_KEY, [fullProduct, ...current]);
    } catch {}
  }

  return fullProduct;
}

export async function updateCatalogProduct(
  id: number,
  updates: Partial<Product>,
): Promise<Product | null> {
  const targetId = Number(id);
  const cleanUpdates: Partial<Product> = { ...updates };
  delete (cleanUpdates as Record<string, unknown>).id;
  delete (cleanUpdates as Record<string, unknown>).createdAt;

  if (
    Array.isArray(cleanUpdates.galleryImages) &&
    (!Array.isArray(cleanUpdates.images) || cleanUpdates.images.length === 0)
  ) {
    cleanUpdates.images = cleanUpdates.galleryImages;
  }

  // Update in DB
  try {
    const [updatedDb] = await db
      .update(products)
      .set({
        ...cleanUpdates,
        updatedAt: new Date(),
      })
      .where(eq(products.id, targetId))
      .returning();

    if (updatedDb) {
      return updatedDb;
    }
  } catch (dbErr) {
    console.warn("Could not update product in DB:", dbErr);
  }

  // Update in Netlify Blobs only when running in Netlify Blobs environment
  if (isNetlifyBlobsAvailable()) {
    try {
      const current = await getAllCatalogProducts();
      const idx = current.findIndex((p) => Number(p.id) === targetId);
      if (idx !== -1) {
        const updatedProduct: Product = {
          ...current[idx],
          ...cleanUpdates,
          id: current[idx].id,
          updatedAt: new Date(),
        };
        current[idx] = updatedProduct;
        const store = getStore(STORE_NAME);
        await store.setJSON(BLOB_KEY, current);
        return updatedProduct;
      }
    } catch {}
  }

  return null;
}

export async function deleteCatalogProduct(id: number): Promise<boolean> {
  const targetId = Number(id);

  // Delete from DB
  try {
    await db.delete(products).where(eq(products.id, targetId));
  } catch (dbErr) {
    console.warn("Could not delete product from DB:", dbErr);
  }

  // Delete from Netlify Blobs only when running in Netlify Blobs environment
  if (isNetlifyBlobsAvailable()) {
    try {
      const current = await getAllCatalogProducts();
      const filtered = current.filter((p) => Number(p.id) !== targetId);
      const store = getStore(STORE_NAME);
      await store.setJSON(BLOB_KEY, filtered);
      return true;
    } catch {}
  }

  return true;
}
