"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import type { Product } from "@/db/schema";
import { STORE_CATEGORY_OPTIONS, DEFAULT_CATEGORY, isSareeCategory } from "@/lib/categories";

const SIZE_OPTIONS = ["Free Size", "XS", "S", "M", "L", "XL", "XXL"];

const MAX_IMAGE_DIMENSION = 1200;

/**
 * Resize and compress raster images in the browser before upload so product
 * payloads remain lightweight (<200KB) and save almost instantaneously.
 */
async function compressImageFile(file: File): Promise<File> {
  if (
    typeof window === "undefined" ||
    file.type === "image/svg+xml" ||
    file.type === "image/gif" ||
    file.size <= 90 * 1024
  ) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
          if (width >= height) {
            height = Math.round((height * MAX_IMAGE_DIMENSION) / width);
            width = MAX_IMAGE_DIMENSION;
          } else {
            width = Math.round((width * MAX_IMAGE_DIMENSION) / height);
            height = MAX_IMAGE_DIMENSION;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const targetType =
          file.type === "image/png" ? "image/webp" : "image/jpeg";

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const ext = targetType === "image/webp" ? "webp" : "jpg";
            const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
            resolve(new File([blob], `${baseName}.${ext}`, { type: targetType }));
          },
          targetType,
          0.82,
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

async function parseResponseSafely(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {
      error:
        res.status === 413
          ? "Image payload is too large. Try fewer or smaller images."
          : text.slice(0, 140) || `Server error (${res.status})`,
    };
  }
}

export type ProductFormValues = {
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  productCode: string;
  clothName: string;
  weaveType: string;
  colourStory: string;
  craftStory: string;
  mainImageUrl: string;
  galleryImages: string[];
  images: string[];
  availableSizes: string[];
  customMeasurementsEnabled: boolean;
  inventoryQuantity: number;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  sortOrder: number;
};

function toFormValues(product?: Product): ProductFormValues {
  if (!product) {
    return {
      name: "",
      slug: "",
      category: DEFAULT_CATEGORY,
      description: "",
      price: 0,
      productCode: "",
      clothName: "",
      weaveType: "",
      colourStory: "",
      craftStory: "",
      mainImageUrl: "",
      galleryImages: [],
      images: [],
      availableSizes: ["Free Size"],
      customMeasurementsEnabled: false,
      inventoryQuantity: 10,
      isActive: true,
      isFeatured: false,
      isNewArrival: false,
      sortOrder: 0,
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    description: product.description,
    price: product.price,
    productCode: product.productCode,
    clothName: product.clothName,
    weaveType: product.weaveType,
    colourStory: product.colourStory,
    craftStory: product.craftStory,
    mainImageUrl: product.mainImageUrl,
    galleryImages: product.galleryImages ?? [],
    images: product.images ?? [],
    availableSizes: product.availableSizes ?? [],
    customMeasurementsEnabled: product.customMeasurementsEnabled,
    inventoryQuantity: product.inventoryQuantity,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    isNewArrival: product.isNewArrival,
    sortOrder: product.sortOrder,
  };
}

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const [values, setValues] = useState<ProductFormValues>(
    toFormValues(product),
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof ProductFormValues>(
    key: K,
    value: ProductFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function toggleSize(size: string) {
    set(
      "availableSizes",
      values.availableSizes.includes(size)
        ? values.availableSizes.filter((s) => s !== size)
        : [...values.availableSizes, size],
    );
  }

  async function handleUpload(files: FileList | File[]) {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      const uploadedUrls: string[] = [];
      for (const rawFile of fileArray) {
        const optimizedFile = await compressImageFile(rawFile);
        const formData = new FormData();
        formData.append("file", optimizedFile);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
          signal: AbortSignal.timeout(25000),
        });
        const data = await parseResponseSafely(res);
        if (!res.ok) {
          throw new Error(data.error || "Upload failed");
        }
        if (data.url) {
          uploadedUrls.push(data.url);
        }
      }

      if (uploadedUrls.length > 0) {
        setValues((prev) => {
          const nextGallery = [...prev.galleryImages, ...uploadedUrls];
          return {
            ...prev,
            mainImageUrl: prev.mainImageUrl || uploadedUrls[0],
            galleryImages: nextGallery,
            images: nextGallery,
          };
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Upload failed. Please try again.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || uploading) return;

    setError(null);
    setSaving(true);

    try {
      const finalName = values.name.trim() || "Contemporary Ikat Creation";
      const finalSlug =
        (values.slug.trim() || finalName)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || `naade-${Date.now().toString(36)}`;
      const finalCode =
        values.productCode.trim() ||
        `NAADE-${Math.floor(1000 + Math.random() * 9000)}`;
      const uniqueGallery = Array.from(
        new Set(values.galleryImages.filter((u) => u && u.trim().length > 0)),
      );
      const finalImage =
        values.mainImageUrl.trim() || uniqueGallery[0] || "/images/hero.jpg";
      const finalPrice = Number(values.price) || 0;
      const finalSizes =
        values.availableSizes.length > 0
          ? values.availableSizes
          : isSareeCategory(values.category)
            ? ["Free Size"]
            : ["S", "M", "L", "XL"];

      // Omit duplicate `images` array in network payload; backend mirrors `galleryImages`
      const payload = {
        ...values,
        name: finalName,
        slug: finalSlug,
        productCode: finalCode,
        mainImageUrl: finalImage,
        galleryImages: uniqueGallery,
        images: [],
        price: finalPrice,
        availableSizes: finalSizes,
        inventoryQuantity:
          Number.isFinite(Number(values.inventoryQuantity)) &&
          Number(values.inventoryQuantity) >= 0
            ? Math.round(Number(values.inventoryQuantity))
            : 10,
        sortOrder: Number(values.sortOrder) || 0,
      };

      const endpoint = product
        ? `/api/admin/products/${product.id}`
        : "/api/admin/products";
      const method = product ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25000),
      });
      const data = await parseResponseSafely(res);

      if (!res.ok) {
        const fieldErrors = Object.entries(data.issues?.fieldErrors ?? {})
          .flatMap(([field, messages]) =>
            Array.isArray(messages)
              ? messages.map((message: string) => `${field}: ${message}`)
              : [],
          )
          .join(" ");
        setError(fieldErrors || data.error || "Unable to save product");
        return;
      }

      router.push("/admin/products");
    } catch (err) {
      const msg =
        err instanceof Error && err.name === "TimeoutError"
          ? "Request timed out while saving. Please try again with smaller images."
          : err instanceof Error
            ? err.message
            : "Unable to save product. Please try again.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <section className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Name"
          value={values.name}
          onChange={(v) => set("name", v)}
          hint="Product title (auto-named if left empty)"
        />
        <TextField
          label="Slug"
          value={values.slug}
          onChange={(value) =>
            set(
              "slug",
              value
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, ""),
            )
          }
          hint="Auto-generated from name if left empty"
        />
        <div>
          <FieldLabel>Category / Collection Tag</FieldLabel>
          <select
            value={values.category}
            onChange={(e) => {
              const nextCat = e.target.value;
              setValues((prev) => ({
                ...prev,
                category: nextCat,
                availableSizes:
                  !product && isSareeCategory(nextCat)
                    ? ["Free Size"]
                    : !product && !isSareeCategory(nextCat)
                      ? ["S", "M", "L", "XL"]
                      : prev.availableSizes,
              }));
            }}
            className="w-full border border-black/20 px-3 py-2.5 text-sm outline-none bg-white"
          >
            {STORE_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {STORE_CATEGORY_OPTIONS.slice(0, 4).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setValues((prev) => ({
                    ...prev,
                    category: opt.value,
                    availableSizes:
                      !product && isSareeCategory(opt.value)
                        ? ["Free Size"]
                        : !product && !isSareeCategory(opt.value)
                          ? ["S", "M", "L", "XL"]
                          : prev.availableSizes,
                  }));
                }}
                className={`px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider border transition-colors ${
                  values.category === opt.value
                    ? "bg-black text-white border-black"
                    : "border-black/20 text-black/65 hover:border-black"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <TextField
          label="Product Code"
          value={values.productCode}
          onChange={(v) => set("productCode", v)}
          hint="SKU code (auto-generated if left empty)"
        />
        <TextField
          label="Price (INR)"
          type="number"
          value={String(values.price)}
          onChange={(v) => set("price", Number(v))}
          hint="Price in INR (optional)"
        />
        <TextField
          label="Inventory Quantity"
          type="number"
          value={String(values.inventoryQuantity)}
          onChange={(v) => set("inventoryQuantity", Number(v))}
        />
        <TextField
          label="Sort Order"
          type="number"
          value={String(values.sortOrder)}
          onChange={(v) => set("sortOrder", Number(v))}
        />
      </section>

      <section>
        <FieldLabel>Description</FieldLabel>
        <textarea
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          rows={3}
          className="w-full border border-black/20 px-3 py-2.5 text-sm outline-none"
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <TextField
          label="Cloth Name"
          value={values.clothName}
          onChange={(v) => set("clothName", v)}
        />
        <TextField
          label="Weave Type"
          value={values.weaveType}
          onChange={(v) => set("weaveType", v)}
        />
        <TextField
          label="Colour Story"
          value={values.colourStory}
          onChange={(v) => set("colourStory", v)}
        />
      </section>

      <section>
        <FieldLabel>Craft Story</FieldLabel>
        <textarea
          value={values.craftStory}
          onChange={(e) => set("craftStory", e.target.value)}
          rows={2}
          className="w-full border border-black/20 px-3 py-2.5 text-sm outline-none"
        />
      </section>

      <section>
        <FieldLabel>Images</FieldLabel>
        <div className="flex flex-wrap gap-3">
          {values.galleryImages.map((img, i) => (
            <div
              key={img + i}
              className="relative h-20 w-20 overflow-hidden border border-black/10"
            >
              <Image
                src={img}
                alt=""
                fill
                unoptimized
                sizes="80px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  const nextGallery = values.galleryImages.filter(
                    (_, idx) => idx !== i,
                  );
                  setValues((prev) => ({
                    ...prev,
                    galleryImages: nextGallery,
                    images: nextGallery,
                    mainImageUrl:
                      prev.mainImageUrl === img
                        ? nextGallery[0] ?? ""
                        : prev.mainImageUrl,
                  }));
                }}
                className="absolute right-0 top-0 bg-black/70 px-1 text-[10px] text-white"
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex h-20 w-20 items-center justify-center border border-dashed border-black/30 text-[11px] text-black/50"
          >
            {uploading ? "…" : "+ Upload"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = e.target.files;
              if (files && files.length > 0) handleUpload(files);
              e.target.value = "";
            }}
          />
        </div>
        <TextField
          label="Main Image URL"
          value={values.mainImageUrl}
          onChange={(v) => set("mainImageUrl", v)}
          hint="Optional: Auto-set from uploaded image, paste an image link, or leaves default showcase image."
        />
      </section>

      <section>
        <FieldLabel>Available Sizes</FieldLabel>
        <div className="flex flex-wrap gap-2">
          {SIZE_OPTIONS.map((size) => (
            <button
              type="button"
              key={size}
              onClick={() => toggleSize(size)}
              className={`px-3 py-1.5 text-xs font-semibold uppercase ${
                values.availableSizes.includes(size)
                  ? "bg-black text-white"
                  : "border border-black/20 text-black/60"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Checkbox
          label="Custom measurements enabled"
          checked={values.customMeasurementsEnabled}
          onChange={(v) => set("customMeasurementsEnabled", v)}
        />
        <Checkbox
          label="Active"
          checked={values.isActive}
          onChange={(v) => set("isActive", v)}
        />
        <Checkbox
          label="Featured"
          checked={values.isFeatured}
          onChange={(v) => set("isFeatured", v)}
        />
        <Checkbox
          label="New Arrival"
          checked={values.isNewArrival}
          onChange={(v) => set("isNewArrival", v)}
        />
      </section>

      {error ? (
        <p className="text-sm text-[var(--color-maroon)]">{error}</p>
      ) : null}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving || uploading}
          className="bg-black px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-50"
        >
          {saving
            ? "Saving…"
            : uploading
              ? "Uploading Image…"
              : product
                ? "Save Changes"
                : "Create Product"}
        </button>
      </div>
    </form>
  );
}

function FieldLabel({ children }: { children: string }) {
  return (
    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-black/60">
      {children}
    </p>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className="flex flex-col">
      <FieldLabel>{label}</FieldLabel>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black"
      />
      {hint ? (
        <span className="mt-1 text-[11px] text-black/40">{hint}</span>
      ) : null}
    </label>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-black/80">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
