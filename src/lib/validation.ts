import { z } from "zod";

export const measurementsSchema = z.object({
  chest: z.string().optional().default(""),
  waist: z.string().optional().default(""),
  shoulder: z.string().optional().default(""),
  sleeveLength: z.string().optional().default(""),
  garmentLength: z.string().optional().default(""),
  neck: z.string().optional().default(""),
});

export const cartItemSchema = z.object({
  cartItemId: z.string().optional().default(() => `item-${Date.now()}`),
  productId: z.union([z.number(), z.string()]).optional().transform((v) => Number(v) || 1),
  slug: z.string().optional().default("naade-item"),
  name: z.string().min(1).default("NAADE Collection Item"),
  category: z.string().optional().default("Ikat Jackets"),
  price: z.preprocess((val) => {
    if (typeof val === "string") {
      const cleaned = val.replace(/[^0-9.]/g, "");
      const num = parseFloat(cleaned);
      return isNaN(num) ? 0 : num;
    }
    return typeof val === "number" && !isNaN(val) ? val : 0;
  }, z.number().nonnegative().default(0)),
  imageUrl: z.string().optional().default(""),
  size: z.string().nullable().optional().default(null),
  isMadeToMeasure: z.boolean().optional().default(false),
  measurements: measurementsSchema.nullable().optional().default(null),
  quantity: z.union([z.number(), z.string()]).optional().transform((v) => Math.max(1, Number(v) || 1)),
});

export const customerInfoSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().min(3, "Enter a valid email address"),
  phone: z.string().min(7, "Enter a valid phone number"),
  address: z.string().min(3, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().min(3, "Enter a valid pincode"),
});

export const createOrderSchema = z.object({
  customer: customerInfoSchema,
  items: z.array(cartItemSchema).min(1, "Your bag is empty"),
});

export type CustomerInfo = z.infer<typeof customerInfoSchema>;


export const submitUpiReferenceSchema = z.object({
  orderReference: z.string().min(5),
  customerUpiReference: z
    .string()
    .trim()
    .min(3, "Enter your UPI reference / UTR number")
    .max(60),
  customerNote: z.string().trim().max(300).optional(),
});

export const adminVerifyPaymentSchema = z.object({
  verifiedTransactionReference: z
    .string()
    .trim()
    .min(3, "Enter the verified bank / PhonePe transaction reference or UTR")
    .max(100),
  notes: z.string().trim().max(500).optional(),
});

export const adminRejectPaymentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Enter reason for cancellation / rejection")
    .max(500),
});
