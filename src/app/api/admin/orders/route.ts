import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getAllOrders, deleteStoredOrder } from "@/lib/order-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const itemRows = await db.select().from(orderItems);

    const grouped = orderRows.map((order) => ({
      ...order,
      items: itemRows.filter((item) => item.orderId === order.id),
    }));

    if (grouped.length > 0) {
      return NextResponse.json({ orders: grouped });
    }
  } catch (error) {
    console.warn("DB orders load fallback to Blobs:", error);
  }

  const blobOrders = await getAllOrders();
  return NextResponse.json(
    { orders: blobOrders },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const id = body?.id;
    const ids = Array.isArray(body?.ids) ? body.ids : id ? [id] : [];

    if (ids.length === 0) {
      return NextResponse.json({ error: "No order IDs provided" }, { status: 400 });
    }

    for (const targetId of ids) {
      const orderId = Number(targetId);
      if (!isNaN(orderId)) {
        await db.delete(orderItems).where(eq(orderItems.orderId, orderId)).catch(() => {});
        await db.delete(orders).where(eq(orders.id, orderId)).catch(() => {});
      } else {
        const [found] = await db
          .select()
          .from(orders)
          .where(eq(orders.orderNumber, String(targetId)))
          .limit(1)
          .catch(() => []);
        if (found) {
          await db.delete(orderItems).where(eq(orderItems.orderId, found.id)).catch(() => {});
          await db.delete(orders).where(eq(orders.id, found.id)).catch(() => {});
        }
      }
      await deleteStoredOrder(targetId);
    }

    return NextResponse.json({ success: true, count: ids.length });
  } catch (err) {
    console.error("Bulk delete orders error:", err);
    return NextResponse.json({ error: "Failed to delete orders" }, { status: 500 });
  }
}
