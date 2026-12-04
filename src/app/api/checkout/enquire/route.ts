import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createOrderSchema } from "@/lib/validation";
import { getAllCatalogProducts } from "@/lib/product-store";
import { saveOrder, getAllOrders } from "@/lib/order-store";
import { sendAdminNewOrderAlert } from "@/lib/email";

export const dynamic = "force-dynamic";

function generateOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `NAADE-${stamp}-${random}`;
}

export async function GET(req: NextRequest) {
  const orderNumber = req.nextUrl.searchParams.get("orderNumber")?.trim();
  if (!orderNumber) {
    return NextResponse.json(
      { error: "orderNumber is required" },
      { status: 400 },
    );
  }

  const headers = {
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  };

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (order) {
      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      return NextResponse.json(
        {
          order: {
            ...order,
            items,
          },
        },
        { headers },
      );
    }
  } catch (err) {
    console.warn("Enquiry DB lookup warning:", err);
  }

  // Fallback store lookup
  try {
    const stored = await getAllOrders();
    const matched = stored.find(
      (o) => o.orderNumber.toUpperCase() === orderNumber.toUpperCase(),
    );
    if (matched) {
      return NextResponse.json({ order: matched }, { headers });
    }
  } catch {}

  return NextResponse.json(
    { error: "Enquiry not found" },
    { status: 404, headers },
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid customer or item details",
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

  // Validate live inventory and resolve trusted pricing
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
    const effectivePrice =
      typeof catalogItem?.price === "number" && !isNaN(catalogItem.price)
        ? catalogItem.price
        : typeof item.price === "number" && !isNaN(item.price) && item.price >= 0
          ? item.price
          : 0;

    return {
      ...item,
      name: catalogItem?.name || item.name || "NAADE Handloom Piece",
      category: catalogItem?.category || item.category || "Ikat Handloom",
      price: effectivePrice,
      imageUrl: catalogItem?.mainImageUrl || item.imageUrl || "",
    };
  });

  const subtotal = resolvedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const shipping = 0;
  const total = subtotal;
  const orderNumber = generateOrderNumber();

  // Save fallback mirror if Netlify Blobs is active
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
    orderStatus: "ENQUIRY",
    items: resolvedItems,
  }).catch(() => null);

  let savedOrder: typeof orders.$inferSelect | null = null;
  let savedItems: (typeof orderItems.$inferSelect)[] = [];

  try {
    const [inserted] = await db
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
        orderStatus: "ENQUIRY",
        phonePeTransactionId: "AWAITING_APPROVAL",
      })
      .returning();

    savedOrder = inserted;

    savedItems = await db
      .insert(orderItems)
      .values(
        resolvedItems.map((item) => ({
          orderId: inserted.id,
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
      )
      .returning();

    sendAdminNewOrderAlert(inserted, savedItems).catch((err) =>
      console.warn("Admin enquiry alert email warning:", err),
    );
  } catch (dbErr) {
    console.error("Failed to save availability enquiry:", dbErr);
    return NextResponse.json(
      { error: "Unable to record availability enquiry. Please try again." },
      { status: 500 },
    );
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://naade.shop";
  const whatsappNumber = "918555909550";
  const enquiryLines = [
    "Hello NAADE, I would like to enquire availability for my order:",
    "",
    `Order Ref: ${orderNumber}`,
    `Customer: ${customer.fullName}`,
    `Phone: ${customer.phone}`,
    `Location: ${customer.city}, ${customer.state} - ${customer.pincode}`,
    "",
    "Items:",
    ...resolvedItems.map((it) => {
      const spec = it.isMadeToMeasure
        ? "Bespoke Measurement"
        : it.size || "Free Size";
      return `- ${it.name} (${spec}) x${it.quantity} - INR ${(it.price * it.quantity).toLocaleString("en-IN")}`;
    }),
    "",
    `Total: INR ${total.toLocaleString("en-IN")}`,
    `Order Link: ${siteUrl}/checkout?enquiry=${encodeURIComponent(orderNumber)}`,
  ];
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(enquiryLines.join("\n"))}`;

  return NextResponse.json(
    {
      success: true,
      orderNumber,
      orderStatus: "ENQUIRY",
      paymentStatus: "PENDING",
      total,
      whatsappUrl,
      order: {
        ...savedOrder,
        items: savedItems,
      },
    },
    { status: 201 },
  );
}
