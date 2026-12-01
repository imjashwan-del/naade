import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { createOrderSchema } from "@/lib/validation";
import { isPhonePeConfigured, initiatePhonePePayment } from "@/lib/phonepe";
import { saveOrder } from "@/lib/order-store";
import { getAllCatalogProducts } from "@/lib/product-store";
import { createRazorpayOrder, RAZORPAY_KEY_ID } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `NAADE-${stamp}-${random}`;
}

const SHIPPING_FEE = 0;
const RAZORPAY_PAYMENT_URL = "https://razorpay.me/@mohammadubaidurrehaman";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid order details",
        issues: parsed.error.flatten(),
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  const { customer, items } = parsed.data;

  // Load catalog to enrich items and validate inventory limits
  const catalogProducts = await getAllCatalogProducts().catch(() => []);
  const catalogMap = new Map(catalogProducts.map((p) => [Number(p.id), p]));

  const qtyByProductId = new Map<number, number>();
  for (const item of items) {
    const pid = Number(item.productId);
    qtyByProductId.set(pid, (qtyByProductId.get(pid) ?? 0) + item.quantity);
  }
  for (const [pid, totalRequested] of qtyByProductId) {
    const catalogItem = catalogMap.get(pid);
    if (catalogItem && typeof catalogItem.inventoryQuantity === "number") {
      if (catalogItem.inventoryQuantity <= 0) {
        return NextResponse.json(
          { error: `${catalogItem.name} is currently out of stock.` },
          { status: 409 },
        );
      }
      if (totalRequested > catalogItem.inventoryQuantity) {
        return NextResponse.json(
          {
            error: `Only ${catalogItem.inventoryQuantity} ${catalogItem.inventoryQuantity === 1 ? "piece" : "pieces"} left for ${catalogItem.name}.`,
          },
          { status: 409 },
        );
      }
    }
  }

  const resolvedItems = items.map((item) => {
    const catalogItem = catalogMap.get(Number(item.productId));
    // Accept whatever price is listed for this product in cart or catalog
    const effectivePrice =
      typeof item.price === "number" && !isNaN(item.price) && item.price >= 0
        ? item.price
        : typeof catalogItem?.price === "number" && !isNaN(catalogItem.price)
        ? catalogItem.price
        : 0;

    return {
      ...item,
      name: item.name || catalogItem?.name || "NAADE Collection Item",
      category: item.category || catalogItem?.category || "Ikat Jackets",
      price: effectivePrice,
      imageUrl: item.imageUrl || catalogItem?.mainImageUrl || "",
    };
  });

  const subtotal = resolvedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const shipping = 0; // Free shipping for all orders
  const total = subtotal;

  const orderNumber = generateOrderNumber();

  // Always persist order in cloud store
  await saveOrder({
    orderNumber,
    customerName: customer.fullName,
    email: customer.email,
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
    state: customer.state,
    pincode: customer.pincode,
    subtotal,
    shipping,
    total,
    paymentStatus: "PENDING",
    orderStatus: "PENDING",
    items: resolvedItems,
  });

  // Also try DB insert if available
  let orderId: number = 0;
  try {
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber,
        customerName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        pincode: customer.pincode,
        subtotal,
        shipping,
        total,
        paymentStatus: "PENDING",
        orderStatus: "PENDING",
        phonePeTransactionId: "PENDING_GATEWAY",
      })
      .returning();
    orderId = order.id;

    await db.insert(orderItems).values(
      resolvedItems.map((item) => ({
        orderId: order.id,
        productId: item.productId > 0 ? item.productId : null,
        productName: item.name,
        category: item.category,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        isMadeToMeasure: item.isMadeToMeasure,
        measurements: item.measurements,
        imageUrl: item.imageUrl,
      })),
    );
  } catch (dbErr) {
    console.warn("DB insert fallback to Blobs:", dbErr);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const redirectUrl = `${siteUrl.replace(/\/$/, "")}/api/checkout/verify?orderNumber=${orderNumber}`;

  // Create official Razorpay Order so the exact product price is locked and prefilled
  let razorpayOrderId: string | null = null;
  const amountInPaise = Math.round(total * 100);

  if (total > 0) {
    try {
      const rzpOrder = await createRazorpayOrder({
        amountInPaise,
        receipt: orderNumber,
        notes: {
          customerName: customer.fullName,
          phone: customer.phone,
          email: customer.email,
          city: customer.city,
        },
      });
      razorpayOrderId = rzpOrder.id;
    } catch (rzpErr) {
      console.warn("Razorpay live order initiation fallback:", rzpErr);
    }
  }

  // Fallback handle URL if needed
  let paymentRedirectUrl = RAZORPAY_PAYMENT_URL;

  // Only attempt PhonePe if explicitly configured in PRODUCTION mode
  if (process.env.PHONEPE_ENV === "PRODUCTION" && isPhonePeConfigured()) {
    try {
      const phonepeResponse = await initiatePhonePePayment({
        merchantOrderId: orderNumber,
        amount: total * 100,
        redirectUrl,
        mobileNumber: customer.phone,
      });

      if (phonepeResponse.redirectUrl) {
        paymentRedirectUrl = phonepeResponse.redirectUrl;
      }
    } catch (phonePeErr) {
      console.warn("PhonePe payment initiation fallback:", phonePeErr);
    }
  }

  return NextResponse.json({
    success: true,
    orderNumber,
    total,
    amountInPaise,
    razorpayOrderId,
    razorpayKey: RAZORPAY_KEY_ID,
    redirectUrl: paymentRedirectUrl,
  });
}
