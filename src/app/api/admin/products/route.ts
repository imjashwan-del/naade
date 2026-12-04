import { NextRequest, NextResponse } from "next/server";
import { productInputSchema } from "@/lib/admin-validation";
import { getAllCatalogProducts, saveCatalogProduct } from "@/lib/product-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const headers = {
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  };
  try {
    const summary = req.nextUrl.searchParams.get("summary") === "1";
    const catalog = await getAllCatalogProducts();

    const result = summary
      ? catalog.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          category: p.category,
          price: p.price,
          productCode: p.productCode,
          mainImageUrl: p.mainImageUrl,
          inventoryQuantity: p.inventoryQuantity,
          isActive: p.isActive,
          isFeatured: p.isFeatured,
          isNewArrival: p.isNewArrival,
          sortOrder: p.sortOrder,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        }))
      : catalog;

    return NextResponse.json({ products: result }, { headers });
  } catch (error) {
    console.error("Failed to load products for admin:", error);
    return NextResponse.json({ products: [] }, { headers });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = productInputSchema.safeParse(body || {});

    const galleryImages = Array.isArray(body?.galleryImages)
      ? body.galleryImages
      : [];
    const images =
      Array.isArray(body?.images) && body.images.length > 0
        ? body.images
        : galleryImages;

    const data = parsed.success
      ? {
          ...parsed.data,
          images:
            parsed.data.images.length > 0
              ? parsed.data.images
              : parsed.data.galleryImages,
        }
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
          mainImageUrl: body?.mainImageUrl || galleryImages[0] || "/images/hero.jpg",
          galleryImages,
          images,
          availableSizes:
            Array.isArray(body?.availableSizes) && body.availableSizes.length > 0
              ? body.availableSizes
              : ["S", "M", "L", "XL"],
          customMeasurementsEnabled: Boolean(body?.customMeasurementsEnabled),
          inventoryQuantity:
            body?.inventoryQuantity !== undefined &&
            body?.inventoryQuantity !== null &&
            !Number.isNaN(Number(body.inventoryQuantity))
              ? Math.max(0, Number(body.inventoryQuantity))
              : 10,
          isActive: body?.isActive !== false,
          isFeatured: Boolean(body?.isFeatured),
          isNewArrival: body?.isNewArrival !== false,
          sortOrder: Number(body?.sortOrder) || 0,
        };

    // Save once to active catalog storage (DB + optional Netlify Blobs)
    const saved = await saveCatalogProduct(data);

    return NextResponse.json({ product: saved }, { status: 201 });
  } catch (err) {
    console.error("Failed to save product:", err);
    return NextResponse.json(
      { error: "Unable to save product. Please try again." },
      { status: 500 },
    );
  }
}
