import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { verifyPhonePePayment } from "@/lib/phonepe";
import { sendOrderConfirmationEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * POST /api/checkout/webhook
 * PhonePe Server-to-Server (S2S) callback endpoint.
 * Acts as an asynchronous safety net if the user closes their browser
 * before the frontend redirect to /api/checkout/verify finishes.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    // In PhonePe V2, order ID is passed either in body or merchantOrderId
    const merchantOrderId =
      body?.data?.merchantOrderId ||
      body?.merchantOrderId ||
      body?.data?.orderId;

    if (!merchantOrderId) {
      return NextResponse.json(
        { error: "Missing merchantOrderId" },
        { status: 400 }
      );
    }

    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, merchantOrderId))
      .limit(1);
    const order = rows[0];

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Already paid
    if (order.paymentStatus === "PAID") {
      return NextResponse.json({ received: true, status: "ALREADY_PAID" });
    }

    // Verify payment directly with PhonePe server-side
    const statusResponse = await verifyPhonePePayment(order.orderNumber);

    if (statusResponse.state !== "COMPLETED") {
      if (statusResponse.state === "FAILED" || statusResponse.state === "CANCELLED") {
        await db
          .update(orders)
          .set({ paymentStatus: statusResponse.state, updatedAt: new Date() })
          .where(eq(orders.id, order.id));
      }
      return NextResponse.json({ received: true, state: statusResponse.state });
    }

    const phonePeTransactionId =
      statusResponse.paymentDetails?.[0]?.transactionId ??
      statusResponse.orderId ??
      order.orderNumber;

    // Mark as PAID & decrement inventory
    const updated = await db.transaction(async (tx) => {
      const [paidOrder] = await tx
        .update(orders)
        .set({
          paymentStatus: "PAID",
          orderStatus: "CONFIRMED",
          phonePeTransactionId,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(orders.id, order.id),
            eq(orders.paymentStatus, "PENDING")
          )
        )
        .returning();

      if (!paidOrder) return false;

      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      for (const item of items) {
        if (item.productId) {
          await tx
            .update(products)
            .set({
              inventoryQuantity: sql`greatest(${products.inventoryQuantity} - ${item.quantity}, 0)`,
            })
            .where(eq(products.id, item.productId));
        }
      }
      return true;
    });

    if (updated) {
      try {
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        await sendOrderConfirmationEmail(order, items);
      } catch (emailErr) {
        console.error("Webhook order confirmation email failed:", emailErr);
      }
    }

    return NextResponse.json({ success: true, orderNumber: order.orderNumber });
  } catch (error) {
    console.error("PhonePe webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook internal error" },
      { status: 500 }
    );
  }
}
