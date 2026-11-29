import { notFound } from "next/navigation";
import { db } from "@/db";
import { orders, orderItems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatPrice, formatDate } from "@/lib/format";
import { LinkButton } from "@/components/Button";
import { ClearCartOnPaid } from "@/components/ClearCartOnPaid";
import { getAllOrders } from "@/lib/order-store";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNumber: string }>;
  searchParams?: Promise<{ paid?: string }>;
}) {
  const { orderNumber } = await params;
  const search = searchParams ? await searchParams : {};
  const isPaidViaParam = search?.paid === "true";

  // 1. Try DB first
  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1)
    .catch(() => []);

  let order: any = orderRows[0];
  let items: any[] = [];

  if (order) {
    items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .catch(() => []);
  } else {
    // 2. Fallback to durable storage
    try {
      const allStored = await getAllOrders();
      const cleanSearch = orderNumber?.trim().toUpperCase();
      const matched = allStored.find(
        (o) => o.orderNumber?.trim().toUpperCase() === cleanSearch
      );
      if (matched) {
        order = {
          ...matched,
          createdAt: new Date(matched.createdAt),
          updatedAt: new Date(matched.updatedAt),
        };
        items = (matched.items || []).map((it: any, idx: number) => ({
          id: it.id || idx + 1,
          orderId: matched.id,
          productId: it.productId || null,
          productName: it.name || it.productName || "NAADE Apparel",
          category: it.category || "Ikat Jackets",
          price: Number(it.price) || 0,
          quantity: Number(it.quantity) || 1,
          size: it.size || null,
          isMadeToMeasure: Boolean(it.isMadeToMeasure),
          measurements: it.measurements || null,
          imageUrl: it.imageUrl || null,
          createdAt: new Date(matched.createdAt),
        }));
      }
    } catch (e) {
      console.warn("Could not read order from store:", e);
    }
  }

  const isPaid = isPaidViaParam || order?.paymentStatus === "PAID";

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
      <ClearCartOnPaid isPaid={true} />

      {/* HEADER WITH SUCCESS BADGE */}
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] mb-4 border border-[var(--gold)]/40">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <div className="eyebrow mb-1">
          {isPaid ? "Payment Verified & Order Confirmed" : "Order Placed Successfully"}
        </div>
        <h1 className="font-serif-display text-3xl sm:text-4xl text-[var(--ink)]">
          Thank you for choosing NAADE
        </h1>
        <p className="mt-3 text-sm opacity-75 max-w-md mx-auto">
          Your order has been recorded in our atelier under reference{" "}
          <strong className="text-[var(--gold)] font-mono tracking-wide">{orderNumber}</strong>.
          A confirmation with tracking details will be sent to your contact details.
        </p>
      </div>

      {/* PAYMENT STATUS BANNER */}
      <div className="mt-8 border border-[var(--gold)]/40 bg-[var(--bg2)]/40 p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-emerald-600 animate-pulse" />
          <div>
            <p className="font-semibold text-sm text-[var(--ink)]">
              {isPaid ? "Payment Confirmed via Razorpay" : "Order Status: Processing"}
            </p>
            <p className="text-xs opacity-70">
              Complimentary Insured Express Delivery across India
            </p>
          </div>
        </div>
        <span className="text-xs uppercase tracking-wider font-semibold px-2.5 py-1 bg-[var(--gold)]/20 text-[var(--gold)] border border-[var(--gold)]/30">
          {isPaid ? "PAID" : "CONFIRMED"}
        </span>
      </div>

      {/* ORDER SUMMARY GRID */}
      {order && (
        <>
          <div className="mt-8 grid gap-4 border-y border-[var(--line)] py-6 grid-cols-2 sm:grid-cols-3 text-left">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-50">
                Order Number
              </p>
              <p className="mt-1 text-sm font-mono font-medium">{order.orderNumber}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-50">
                Payment Mode
              </p>
              <p className="mt-1 text-sm font-medium text-[var(--gold)]">
                {order.paymentGateway || "Razorpay Prepaid"}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-50">
                Order Date
              </p>
              <p className="mt-1 text-sm">{formatDate(order.createdAt)}</p>
            </div>
          </div>

          {/* PRODUCTS BREAKDOWN */}
          <div className="mt-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-50 mb-3">
              Items Ordered
            </p>
            <div className="flex flex-col divide-y divide-[var(--line)]">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4 py-3.5 text-sm">
                  <div>
                    <p className="font-serif-display text-base leading-tight text-[var(--ink)]">
                      {item.productName} &times; {item.quantity}
                    </p>
                    <p className="mt-1 text-xs opacity-65">
                      {item.isMadeToMeasure
                        ? "Bespoke / Custom Made to Measure"
                        : item.size
                        ? `Size: ${item.size}`
                        : "Standard"}
                    </p>
                  </div>
                  <p className="whitespace-nowrap font-medium text-[var(--gold)]">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between border-t border-[var(--line)] pt-4 text-base font-serif-display font-medium">
              <span>Total (Complimentary Shipping)</span>
              <span className="text-[var(--gold)] font-bold">{formatPrice(order.total)}</span>
            </div>
          </div>

          {/* DELIVERY DETAILS */}
          {order.customerName && (
            <div className="mt-8 border-t border-[var(--line)] pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-50 mb-2">
                Shipping Destination
              </p>
              <p className="text-sm leading-relaxed opacity-85">
                <strong>{order.customerName}</strong>
                <br />
                {order.address}, {order.city}, {order.state} &mdash; {order.pincode}
                <br />
                Mobile: {order.phone} &bull; Email: {order.email}
              </p>
            </div>
          )}
        </>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <LinkButton href="/shop">Continue Browsing Collection</LinkButton>
        <Link
          href="/track-order"
          className="inline-flex items-center justify-center border border-[var(--line)] px-6 py-3 text-xs uppercase tracking-wider font-semibold text-[var(--ink)] hover:bg-[var(--bg2)]/50 transition-colors"
        >
          Track Your Delivery
        </Link>
      </div>
    </main>
  );
}
