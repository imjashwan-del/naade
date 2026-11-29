import { NextRequest, NextResponse } from "next/server";
import { productInputSchema } from "@/lib/admin-validation";
import { getAllCatalogProducts, saveCatalogProduct } from "@/lib/product-store";
import { db } from "@/db";
import { products } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const catalog = await getAllCatalogProducts();
    return NextResponse.json(
      { products: catalog },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      },
    );
  } catch (error) {
    console.error("Failed to load products for admin:", error);
    return NextResponse.json(
      { products: [] },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = productInputSchema.safeParse(body || {});

    const data = parsed.success
      ? parsed.data
      : {
          name: body?.name || "Contemporary Ikat Creation",
          slug: `naade-${Date.now().toString(36)}`,
          category: body?.category || "jacket",
          description: body?.description || "Authentic handwoven Pochampally Ikat creation.",
          price: Number(body?.price) || 0,
          productCode: body?.productCode || `NAADE-${Math.floor(1000 + Math.random() * 9000)}`,
          clothName: body?.clothName || "Pochampally Ikat",
          weaveType: body?.weaveType || "Traditional Double Ikat",
          colourStory: body?.colourStory || "Natural Heritage Dyes",
          craftStory: body?.craftStory || "Handcrafted by master artisans in Telangana.",
          mainImageUrl: body?.mainImageUrl || "/images/hero.jpg",
          galleryImages: Array.isArray(body?.galleryImages) ? body.galleryImages : [],
          images: Array.isArray(body?.images) ? body.images : [],
          availableSizes:
            Array.isArray(body?.availableSizes) && body.availableSizes.length > 0
              ? body.availableSizes
              : ["S", "M", "L", "XL"],
          customMeasurementsEnabled: Boolean(body?.customMeasurementsEnabled),
          inventoryQuantity: Number(body?.inventoryQuantity) || 10,
          isActive: body?.isActive !== false,
          isFeatured: Boolean(body?.isFeatured),
          isNewArrival: body?.isNewArrival !== false,
          sortOrder: Number(body?.sortOrder) || 0,
        };

    // Save directly to persistent cloud store
    const saved = await saveCatalogProduct(data as any);

    // Also attempt DB insert if DB is connected
    try {
      await db.insert(products).values({
        ...saved,
        id: undefined as any,
      } as any);
    } catch {}

    return NextResponse.json({ product: saved }, { status: 201 });
  } catch (err) {
    console.error("Failed to save product:", err);
    return NextResponse.json(
      { error: "Unable to save product. Please try again." },
      { status: 500 }
    );
  }
}
