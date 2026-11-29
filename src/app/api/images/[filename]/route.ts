import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@netlify/blobs";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> },
) {
  try {
    const { filename } = await params;
    const store = getStore("product-images");
    const entry = await store.getWithMetadata(filename, { type: "arrayBuffer" });

    if (!entry || !entry.data) {
      return new NextResponse("Image not found", { status: 404 });
    }

    const contentType = (entry.metadata?.contentType as string) || "image/jpeg";

    return new NextResponse(entry.data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error("Error retrieving blob image:", error);
    return new NextResponse("Image not found", { status: 404 });
  }
}
