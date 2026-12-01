import { NextRequest, NextResponse } from "next/server";
import {
  getAllCatalogProducts,
  updateCatalogProduct,
  deleteCatalogProduct,
} from "@/lib/product-store";
import { productInputSchema } from "@/lib/admin-validation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = Number(id);
  const catalog = await getAllCatalogProducts();
  const product = catalog.find((p) => Number(p.id) === numId);

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ product });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = Number(id);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  const dataToUpdate = parsed.success
    ? {
        ...parsed.data,
        images:
          parsed.data.images.length > 0
            ? parsed.data.images
            : parsed.data.galleryImages,
      }
    : body;

  const updated = await updateCatalogProduct(numId, dataToUpdate);

  if (!updated) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(
    { product: updated },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = Number(id);
  const body = await req.json().catch(() => null);

  if (typeof body?.isActive !== "boolean") {
    return NextResponse.json(
      { error: "isActive must be a boolean" },
      { status: 400 },
    );
  }

  const updated = await updateCatalogProduct(numId, { isActive: body.isActive });

  if (!updated) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json(
    { product: updated },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numId = Number(id);
  const deleted = await deleteCatalogProduct(numId);

  if (!deleted) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
