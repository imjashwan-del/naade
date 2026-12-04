import { z } from "zod";

export const productInputSchema = z.object({
  name: z.string().optional().transform((v) => v?.trim() || "Contemporary Ikat Creation"),
  slug: z.string().optional().transform((v) => {
    const cleaned = (v || "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    return cleaned && cleaned.length >= 2 ? cleaned : `naade-${Date.now().toString(36)}`;
  }),
  category: z.string().optional().transform((v) => v?.trim() || "Silk Sarees"),
  description: z.string().optional().transform((v) => v?.trim() || "Authentic handwoven Pochampally Ikat creation."),
  price: z.union([z.number(), z.string()]).optional().transform((v) => {
    if (typeof v === "string") {
      const cleaned = v.replace(/[^0-9.]/g, "");
      const num = parseFloat(cleaned);
      return isNaN(num) || num < 0 ? 0 : Math.round(num);
    }
    const num = Number(v);
    return isNaN(num) || num < 0 ? 0 : Math.round(num);
  }),
  productCode: z.string().optional().transform((v) => v?.trim() || `NAADE-${Math.floor(1000 + Math.random() * 9000)}`),
  clothName: z.string().optional().transform((v) => v?.trim() || "Pochampally Ikat"),
  weaveType: z.string().optional().transform((v) => v?.trim() || "Traditional Double Ikat"),
  colourStory: z.string().optional().transform((v) => v?.trim() || "Natural Heritage Dyes"),
  craftStory: z.string().optional().transform((v) => v?.trim() || "Handcrafted by master artisans in Telangana."),
  mainImageUrl: z.string().optional().transform((v) => v?.trim() || "/images/hero.jpg"),
  galleryImages: z.array(z.string()).optional().default([]),
  images: z.array(z.string()).optional().default([]),
  productVideoUrl: z.string().optional().nullable().default(null),
  availableSizes: z.array(z.string()).optional().transform((v) => (v && v.length > 0 ? v : ["Free Size"])),
  customMeasurementsEnabled: z.boolean().optional().default(false),
  inventoryQuantity: z.union([z.number(), z.string()]).optional().transform((v) => {
    const num = Number(v);
    return isNaN(num) || num < 0 ? 10 : Math.round(num);
  }),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(true),
  sortOrder: z.union([z.number(), z.string()]).optional().transform((v) => {
    const num = Number(v);
    return isNaN(num) ? 0 : Math.round(num);
  }),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const orderStatusValues = [
  "ENQUIRY",
  "APPROVED",
  "UNAVAILABLE",
  "PENDING",
  "CONFIRMED",
  "IN PRODUCTION",
  "READY",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export const paymentStatusValues = ["PENDING", "PAID", "FAILED", "REFUNDED"] as const;
