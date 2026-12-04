import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { verifyPhonePePayment } from "@/lib/phonepe";
import { sendOrderConfirmationEmail, sendAdminNewOrderAlert } from "@/lib/email";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { updateOrderStatus } from "@/lib/order-store";

export const dynamic = "force-dynamic";

/**
 * GET /api/checkout/verify?orderNumber=NAADE-XXXX
 *
 * PhonePe redirects the user here after payment (success or failure).
 * We verify the payment status server-side using the PhonePe Status API
 * and then redirect the user to the appropriate confirmation or failure page.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber");

  if (!orderNumber) {
    return NextResponse.redirect(
      new URL("/checkout?error=missing_order", req.url),
    );
  }

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);
  const order = rows[0];

  if (!order) {
    return NextResponse.redirect(
      new URL("/checkout?error=order_not_found", req.url),
    );
  }

  // Already confirmed — idempotent redirect
  if (order.paymentStatus === "PAID") {
    return NextResponse.redirect(
      new URL(`/order-confirmation/${orderNumber}`, req.url),
    );
  }

  // Verify payment status with PhonePe server-side
  try {
    const statusResponse = await verifyPhonePePayment(order.orderNumber);

    // V2: state is top-level — "COMPLETED" | "PENDING" | "FAILED" | "CANCELLED"
    if (statusResponse.state !== "COMPLETED") {
      return NextResponse.redirect(
        new URL(`/checkout?error=payment_failed&order=${orderNumber}`, req.url),
      );
    }

    const phonePeTransactionId =
      statusResponse.paymentDetails?.[0]?.transactionId ??
      statusResponse.orderId ??
      order.orderNumber;

    // Mark order as paid in a transaction and decrement inventory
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
            eq(orders.paymentStatus, "PENDING"),
          ),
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

    if (!updated) {
      // Race condition — another request already updated it
      return NextResponse.redirect(
        new URL(`/order-confirmation/${orderNumber}`, req.url),
      );
    }

    // Trigger customer confirmation email and admin alert asynchronously
    try {
      const allItems = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));
      const [finalOrder] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, order.id))
        .limit(1);

      if (finalOrder) {
        Promise.allSettled([
          sendOrderConfirmationEmail(finalOrder, allItems),
          sendAdminNewOrderAlert(finalOrder, allItems),
        ]).catch((err) => console.error("Email notification dispatch error:", err));
      }
    } catch (e) {
      console.error("Failed to load order for email notification:", e);
    }

    return NextResponse.redirect(
      new URL(`/order-confirmation/${orderNumber}`, req.url),
    );
  } catch (error) {
    console.error("PhonePe verification error:", error);
    return NextResponse.redirect(
      new URL(`/checkout?error=verification_error&order=${orderNumber}`, req.url),
    );
  }
}


export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { orderNumber, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!orderNumber || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json({ error: "Missing verification parameters" }, { status: 400 });
    }

    const isValid = verifyRazorpaySignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });

    if (!isValid) {
      console.warn("Invalid Razorpay signature for order:", orderNumber);
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    // Update persistent Netlify Blobs store
    await updateOrderStatus(orderNumber, {
      paymentStatus: "PAID",
      orderStatus: "CONFIRMED",
    });

    // Update Database and decrement inventory
    try {
      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, orderNumber))
        .limit(1);

      if (order && order.paymentStatus !== "PAID") {
        await db
          .update(orders)
          .set({
            paymentStatus: "PAID",
            orderStatus: "CONFIRMED",
            phonePeTransactionId: razorpayPaymentId,
            updatedAt: new Date(),
          })
          .where(eq(orders.id, order.id));

        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        for (const item of items) {
          if (item.productId) {
            await db
              .update(products)
              .set({
                inventoryQuantity: sql`greatest(${products.inventoryQuantity} - ${item.quantity}, 0)`,
              })
              .where(eq(products.id, item.productId));
          }
        }

        revalidatePath("/");
        revalidatePath("/shop");

        // Trigger emails asynchronously
        Promise.allSettled([
          sendOrderConfirmationEmail(order, items),
          sendAdminNewOrderAlert(order, items),
        ]).catch((err) => console.error("Email notification dispatch error:", err));
      }
    } catch (dbErr) {
      console.warn("DB payment status update warning:", dbErr);
    }

    return NextResponse.json({ success: true, orderNumber });
  } catch (err) {
    console.error("Razorpay verification failed:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
