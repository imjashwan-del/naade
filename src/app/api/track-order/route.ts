import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const trackSchema = z.object({
  orderNumber: z.string().trim().min(3),
  contact: z.string().trim().min(3), // phone or email
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid order number and email or phone." },
      { status: 400 }
    );
  }

  const { orderNumber, contact } = parsed.data;
  const normalizedContact = contact.toLowerCase();

  const [order] = await db
    .select({
      orderNumber: orders.orderNumber,
      orderStatus: orders.orderStatus,
      paymentStatus: orders.paymentStatus,
      trackingCarrier: orders.trackingCarrier,
      trackingNumber: orders.trackingNumber,
      trackingUrl: orders.trackingUrl,
      createdAt: orders.createdAt,
      customerName: orders.customerName,
      email: orders.email,
      phone: orders.phone,
      id: orders.id,
      total: orders.total,
    })
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber.toUpperCase()))
    .limit(1);

  if (
    !order ||
    (order.email.toLowerCase() !== normalizedContact &&
      !order.phone.includes(contact))
  ) {
    return NextResponse.json(
      { error: "No matching order found. Please verify your order number and contact details." },
      { status: 404 }
    );
  }

  const items = await db
    .select({
      id: orderItems.id,
      productName: orderItems.productName,
      quantity: orderItems.quantity,
      size: orderItems.size,
      isMadeToMeasure: orderItems.isMadeToMeasure,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return NextResponse.json({
    order: {
      orderNumber: order.orderNumber,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      trackingCarrier: order.trackingCarrier,
      trackingNumber: order.trackingNumber,
      trackingUrl: order.trackingUrl,
      createdAt: order.createdAt,
      customerName: order.customerName,
      total: order.total,
      items,
    },
  });
}
