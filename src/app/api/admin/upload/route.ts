import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { randomUUID } from "node:crypto";
import path from "path";
import { getStore } from "@netlify/blobs";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
];

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WEBP, or SVG images are allowed" },
        { status: 400 },
      );
    }

    if (file.size > 12 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image must be smaller than 12MB" },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : file.type === "image/svg+xml"
            ? "svg"
            : "jpg";
    const filename = `${randomUUID()}.${ext}`;

    // 1. Try Netlify Blobs storage (preferred cloud persistent object store)
    try {
      const store = getStore("product-images");
      await store.set(filename, arrayBuffer, {
        metadata: { contentType: file.type },
      });
      return NextResponse.json({ url: `/api/images/${filename}` });
    } catch (blobErr) {
      console.warn("Netlify Blobs upload not ready, trying filesystem or inline data URL:", blobErr);
    }

    // 2. Try writing to public/uploads (local development or writable environments)
    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadsDir, { recursive: true });
      await writeFile(path.join(uploadsDir, filename), buffer);
      return NextResponse.json({ url: `/uploads/${filename}` });
    } catch (fsErr) {
      console.warn("Filesystem write restricted, using inline data URL fallback:", fsErr);
    }

    // 3. Ultra-resilient fallback: Base64 Data URL (guaranteed to render and save in all environments)
    const base64DataUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
    return NextResponse.json({ url: base64DataUrl });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Image upload failed. Please try again." },
      { status: 500 },
    );
  }
}
