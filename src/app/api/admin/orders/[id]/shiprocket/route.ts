import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isShiprocketConfigured, createShiprocketOrder } from "@/lib/shiprocket";
import { updateOrderStatus } from "@/lib/order-store";
import { sendOrderStatusEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const orderId = Number(id);

    if (isNaN(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    if (!isShiprocketConfigured()) {
      return NextResponse.json(
        {
          error:
            "Shiprocket credentials not found. Please add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD to your environment.",
          code: "CREDENTIALS_MISSING",
        },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const packageDetails = body?.packageDetails;

    // Send order to Shiprocket
    const result = await createShiprocketOrder({
      orderNumber: order.orderNumber,
      orderDate: order.createdAt,
      customerName: order.customerName,
      email: order.email,
      phone: order.phone,
      address: order.address,
      city: order.city,
      state: order.state,
      pincode: order.pincode,
      subtotal: order.subtotal,
      total: order.total,
      paymentStatus: order.paymentStatus,
      items: items.map((i) => ({
        productName: i.productName,
        productCode: i.productId ? `PROD-${i.productId}` : "NAADE-IKAT",
        quantity: i.quantity,
        price: i.price,
        size: i.size,
      })),
      packageDetails,
    });

    const trackingNumber = String(
      result.awb_code || result.shipment_id || result.order_id
    );
    const trackingUrl = `https://shiprocket.co/tracking/${trackingNumber}`;
    const trackingCarrier = result.courier_name
      ? `Shiprocket - ${result.courier_name}`
      : "Shiprocket";

    // Update database order status to READY and save tracking
    const [updatedOrder] = await db
      .update(orders)
      .set({
        orderStatus: "READY",
        trackingCarrier,
        trackingNumber,
        trackingUrl,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId))
      .returning();

    // Also update order store if active
    await updateOrderStatus(order.orderNumber, {
      orderStatus: "READY",
    }).catch(() => {});

    // Notify customer asynchronously
    if (updatedOrder) {
      sendOrderStatusEmail(updatedOrder).catch((err) =>
        console.error("Failed to send order status email:", err)
      );
    }

    const courierNote = result.courier_name
      ? ` Courier: ${result.courier_name}${result.selected_rate ? ` (₹${result.selected_rate})` : ""}.`
      : "";
    const awbNote = result.awb_code
      ? ` AWB: ${result.awb_code}.`
      : result.awb_warning
        ? ` Note: ${result.awb_warning}.`
        : "";

    return NextResponse.json({
      success: true,
      message: `Order pushed to Shiprocket! Shipment ID: ${result.shipment_id}.${courierNote}${awbNote}`,
      shiprocket: result,
      order: updatedOrder,
    });
  } catch (error: any) {
    console.error("Shiprocket order creation error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to push order to Shiprocket" },
      { status: 500 }
    );
  }
}
