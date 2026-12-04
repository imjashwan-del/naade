import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { isPhonePeConfigured, initiatePhonePePayment } from "@/lib/phonepe";
import { createRazorpayOrder, RAZORPAY_KEY_ID } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

const RAZORPAY_PAYMENT_URL = "https://razorpay.me/@mohammadubaidurrehaman";

/**
 * Initiates payment strictly AFTER an admin has approved the customer's
 * availability enquiry (orderStatus === "APPROVED").
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const orderNumber =
    typeof body?.orderNumber === "string" ? body.orderNumber.trim() : "";

  if (!orderNumber) {
    return NextResponse.json(
      {
        error:
          "Please enquire availability first before initiating payment.",
      },
      { status: 403 },
    );
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order) {
    return NextResponse.json(
      { error: "Enquiry order not found. Please submit an availability enquiry first." },
      { status: 404 },
    );
  }

  if (order.paymentStatus === "PAID") {
    return NextResponse.json(
      { error: "This order has already been paid." },
      { status: 409 },
    );
  }

  if (order.orderStatus !== "APPROVED") {
    const statusMessage =
      order.orderStatus === "ENQUIRY"
        ? "Payment cannot be initiated yet. Your availability enquiry is waiting for admin approval."
        : order.orderStatus === "UNAVAILABLE" || order.orderStatus === "CANCELLED"
          ? "This enquiry was marked unavailable and cannot be paid."
          : "Order must be approved by the store before payment can proceed.";

    return NextResponse.json({ error: statusMessage }, { status: 403 });
  }

  // Double-check live stock before creating payment intent
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const productIds = [
    ...new Set(items.map((i) => i.productId).filter((id): id is number => Boolean(id))),
  ];
  if (productIds.length > 0) {
    const dbProducts = await db
      .select()
      .from(products)
      .where(inArray(products.id, productIds));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    const qtyByProd = new Map<number, number>();
    for (const item of items) {
      if (item.productId) {
        qtyByProd.set(
          item.productId,
          (qtyByProd.get(item.productId) ?? 0) + item.quantity,
        );
      }
    }
    for (const [pid, qty] of qtyByProd) {
      const prod = productMap.get(pid);
      if (prod && prod.inventoryQuantity < qty) {
        return NextResponse.json(
          {
            error: `Only ${prod.inventoryQuantity} pieces left for ${prod.name}.`,
          },
          { status: 409 },
        );
      }
    }
  }

  const total = order.total;
  const amountInPaise = Math.round(total * 100);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const redirectUrl = `${siteUrl.replace(/\/$/, "")}/api/checkout/verify?orderNumber=${orderNumber}`;

  let razorpayOrderId: string | null = null;
  if (total > 0) {
    try {
      const rzpOrder = await createRazorpayOrder({
        amountInPaise,
        receipt: orderNumber,
        notes: {
          customerName: order.customerName,
          phone: order.phone,
          email: order.email,
          city: order.city,
        },
      });
      razorpayOrderId = rzpOrder.id;
    } catch (rzpErr) {
      console.warn("Razorpay live order initiation fallback:", rzpErr);
    }
  }

  let paymentRedirectUrl = RAZORPAY_PAYMENT_URL;
  if (process.env.PHONEPE_ENV === "PRODUCTION" && isPhonePeConfigured()) {
    try {
      const phonepeResponse = await initiatePhonePePayment({
        merchantOrderId: orderNumber,
        amount: total * 100,
        redirectUrl,
        mobileNumber: order.phone,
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
