import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { randomUUID } from "node:crypto";
import path from "path";
import { put } from "@vercel/blob";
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

function isNetlifyBlobsAvailable(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.SITE_ID,
  );
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WEBP, GIF, or SVG images are allowed" },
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
            : file.type === "image/gif"
              ? "gif"
              : "jpg";
    const filename = `${randomUUID()}.${ext}`;

    // 1. Upload to Vercel Blob CDN when BLOB_READ_WRITE_TOKEN is configured
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      try {
        const blob = await put(`products/${filename}`, buffer, {
          access: "public",
          contentType: file.type,
          addRandomSuffix: false,
        });
        return NextResponse.json({ url: blob.url });
      } catch (vercelBlobErr) {
        console.warn("Vercel Blob upload failed, falling back:", vercelBlobErr);
      }
    }

    // 2. Try Netlify Blobs storage only when running on Netlify
    if (isNetlifyBlobsAvailable()) {
      try {
        const store = getStore("product-images");
        await store.set(filename, arrayBuffer, {
          metadata: { contentType: file.type },
        });
        return NextResponse.json({ url: `/api/images/${filename}` });
      } catch (blobErr) {
        console.warn("Netlify Blobs upload failed, falling back:", blobErr);
      }
    }

    // 3. Try writing to public/uploads when not on read-only Vercel serverless
    if (!process.env.VERCEL) {
      try {
        const uploadsDir = path.join(process.cwd(), "public", "uploads");
        await mkdir(uploadsDir, { recursive: true });
        await writeFile(path.join(uploadsDir, filename), buffer);
        return NextResponse.json({ url: `/uploads/${filename}` });
      } catch (fsErr) {
        console.warn("Filesystem write restricted, using inline data URL fallback:", fsErr);
      }
    }

    // 4. Last-resort inline Data URL fallback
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
