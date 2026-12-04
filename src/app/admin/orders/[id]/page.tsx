"use client";

import { startTransition, useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import type { Order, OrderItem } from "@/db/schema";
import { orderStatusValues, paymentStatusValues } from "@/lib/admin-validation";

type OrderWithItems = Order & { items: OrderItem[] };

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [tracking, setTracking] = useState({
    carrier: "",
    number: "",
    url: "",
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [pushingToShiprocket, setPushingToShiprocket] = useState(false);

  async function handleOrderReadyShiprocket() {
    if (!order) return;
    const ok = window.confirm(
      `Mark order ${order.orderNumber} as READY and push directly to Shiprocket?`
    );
    if (!ok) return;

    setPushingToShiprocket(true);
    setNotice(null);

    try {
      const res = await fetch(`/api/admin/orders/${id}/shiprocket`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      const data = await res.json();
      if (res.ok) {
        setNotice(`✓ ${data.message || "Order is READY and sent to Shiprocket!"}`);
        await load();
      } else {
        setNotice(`⚠️ ${data.error || "Failed to push to Shiprocket."}`);
      }
    } catch {
      setNotice("⚠️ Network error communicating with Shiprocket API.");
    } finally {
      setPushingToShiprocket(false);
    }
  }

  async function handleDeleteOrder() {
    if (!order) return;
    const ok = window.confirm(
      `Permanently delete order ${order.orderNumber}? This action cannot be undone.`
    );
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/admin/orders");
      } else {
        alert("Failed to delete order.");
        setDeleting(false);
      }
    } catch {
      alert("Network error.");
      setDeleting(false);
    }
  }

  async function load() {
    const res = await fetch(`/api/admin/orders/${id}`);
    const data = await res.json();
    startTransition(() => {
      setOrder(data.order ?? null);
      if (data.order) {
        setTracking({
          carrier: data.order.trackingCarrier ?? "",
          number: data.order.trackingNumber ?? "",
          url: data.order.trackingUrl ?? "",
        });
      }
    });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateStatus(
    field: "orderStatus" | "paymentStatus",
    value: string,
  ) {
    setSaving(true);
    setNotice(null);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    if (!res.ok)
      setNotice("Unable to update the order status. Please try again.");
    else await load();
    setSaving(false);
  }

  async function saveTracking(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trackingCarrier: tracking.carrier || null,
        trackingNumber: tracking.number || null,
        trackingUrl: tracking.url || null,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setNotice(data?.error || "Unable to save tracking details.");
    } else {
      setNotice("Tracking details saved.");
      await load();
    }
    setSaving(false);
  }

  if (!order) return <p className="text-sm text-black/50">Loading order…</p>;

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl">Order {order.orderNumber}</h1>
          <p className="mt-1 text-xs text-black/50">
            Placed {formatDate(order.createdAt)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDeleteOrder}
          disabled={deleting}
          className="px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-red-700 text-white hover:bg-red-800 transition-colors shadow-sm disabled:opacity-50"
        >
          {deleting ? "Deleting…" : "Delete Order"}
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
            Customer
          </p>
          <p className="mt-1 text-sm">{order.customerName}</p>
          <p className="text-sm text-black/60">{order.phone}</p>
          <p className="text-sm text-black/60">{order.email}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
            Delivery Address
          </p>
          <p className="mt-1 text-sm text-black/70">
            {order.address}, {order.city}, {order.state} {order.pincode}
          </p>
        </div>
      </div>

      {notice ? (
        <p role="status" className="mt-5 text-sm font-medium text-[var(--color-maroon)]">
          {notice}
        </p>
      ) : null}

      {/* Availability Enquiry Approval Panel */}
      {(order.orderStatus === "ENQUIRY" ||
        order.orderStatus === "APPROVED" ||
        order.orderStatus === "UNAVAILABLE") &&
        order.paymentStatus !== "PAID" && (
          <div
            className={`mt-6 border p-5 ${
              order.orderStatus === "APPROVED"
                ? "border-emerald-300 bg-emerald-50/70"
                : order.orderStatus === "UNAVAILABLE"
                  ? "border-red-300 bg-red-50/70"
                  : "border-amber-300 bg-amber-50/70"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-serif-display text-base font-semibold text-[var(--color-charcoal)]">
                  {order.orderStatus === "ENQUIRY"
                    ? "Availability Enquiry — Waiting for Approval"
                    : order.orderStatus === "APPROVED"
                      ? "Availability Approved — Payment Unlocked for Customer"
                      : "Marked Unavailable — Payment Blocked"}
                </p>
                <p className="mt-1 text-xs text-black/65">
                  {order.orderStatus === "ENQUIRY"
                    ? "Confirm loom/inventory availability and tick Approve so the customer can proceed to payment."
                    : order.orderStatus === "APPROVED"
                      ? "Customer can now complete Razorpay payment on their checkout page."
                      : "Customer has been informed the items are unavailable."}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer hover:bg-emerald-800 transition-colors">
                  <input
                    type="checkbox"
                    checked={order.orderStatus === "APPROVED"}
                    disabled={saving}
                    onChange={(e) =>
                      updateStatus(
                        "orderStatus",
                        e.target.checked ? "APPROVED" : "ENQUIRY",
                      )
                    }
                    className="h-4 w-4 accent-white cursor-pointer"
                  />
                  <span>
                    {order.orderStatus === "APPROVED"
                      ? "✓ Order Approved for Payment"
                      : "Tick to Approve Order"}
                  </span>
                </label>
                {order.orderStatus !== "UNAVAILABLE" && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => updateStatus("orderStatus", "UNAVAILABLE")}
                    className="px-3.5 py-2.5 border border-red-300 bg-white text-red-700 text-xs font-semibold uppercase tracking-wider hover:bg-red-50 disabled:opacity-50"
                  >
                    Mark Unavailable
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      {/* Shiprocket Fulfillment Panel */}
      <div className="mt-6 border border-indigo-200 bg-indigo-50/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif-display text-base font-semibold text-indigo-950">
                Shiprocket Logistics
              </span>
              {order.trackingCarrier?.toLowerCase().includes("shiprocket") && (
                <span className="bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Synced
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-indigo-900/70">
              {order.trackingCarrier?.toLowerCase().includes("shiprocket")
                ? `Order is synced with Shiprocket. Tracking ID: ${order.trackingNumber || "Assigned"}`
                : "Clicking 'Order Ready' creates the shipment in your Shiprocket App for pickup."}
            </p>
          </div>

          <button
            type="button"
            disabled={saving || pushingToShiprocket || order.orderStatus === "READY"}
            onClick={handleOrderReadyShiprocket}
            className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all shadow-sm ${
              order.orderStatus === "READY"
                ? "bg-emerald-700 text-white cursor-default"
                : "bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-50"
            }`}
          >
            {pushingToShiprocket
              ? "Pushing to Shiprocket…"
              : order.orderStatus === "READY"
                ? "✓ Order Ready (In Shiprocket)"
                : "🚀 Mark Order Ready & Push to Shiprocket"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
            Order Status
          </span>
          <select
            value={order.orderStatus}
            disabled={saving}
            onChange={(e) => updateStatus("orderStatus", e.target.value)}
            className="border border-black/20 px-3 py-2.5 text-sm"
          >
            {orderStatusValues.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
            Payment Status
          </span>
          <select
            value={order.paymentStatus}
            disabled={saving}
            onChange={(e) => updateStatus("paymentStatus", e.target.value)}
            className="border border-black/20 px-3 py-2.5 text-sm"
          >
            {paymentStatusValues.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>

      <form
        onSubmit={saveTracking}
        className="mt-8 border-t border-black/10 pt-6"
      >
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
          Shipment tracking
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-xs text-black/60">
            Carrier
            <input
              value={tracking.carrier}
              onChange={(e) =>
                setTracking((value) => ({ ...value, carrier: e.target.value }))
              }
              className="border border-black/20 px-3 py-2.5 text-sm text-black"
              placeholder="Courier name"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-black/60">
            Tracking number
            <input
              value={tracking.number}
              onChange={(e) =>
                setTracking((value) => ({ ...value, number: e.target.value }))
              }
              className="border border-black/20 px-3 py-2.5 text-sm text-black"
              placeholder="Tracking ID"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-black/60">
            Tracking URL
            <input
              type="url"
              value={tracking.url}
              onChange={(e) =>
                setTracking((value) => ({ ...value, url: e.target.value }))
              }
              className="border border-black/20 px-3 py-2.5 text-sm text-black"
              placeholder="https://…"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 bg-black px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-50"
        >
          Save tracking
        </button>
      </form>

      <div className="mt-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-black/50">
          Products
        </p>
        <div className="mt-3 flex flex-col divide-y divide-black/10">
          {order.items.map((item) => (
            <div key={item.id} className="py-4 text-sm">
              <div className="flex justify-between">
                <p className="font-medium">
                  {item.productName} &times; {item.quantity}
                </p>
                <p>{formatPrice(item.price * item.quantity)}</p>
              </div>
              <p className="mt-1 text-xs text-black/50">
                {item.isMadeToMeasure
                  ? "Made to Measure"
                  : item.size
                    ? `Size ${item.size}`
                    : "—"}
              </p>
              {item.isMadeToMeasure && item.measurements ? (
                <dl className="mt-2 grid grid-cols-3 gap-2 text-xs text-black/60">
                  {Object.entries(item.measurements).map(([key, value]) => (
                    <div key={key} className="flex gap-1">
                      <dt className="font-medium capitalize">{key}:</dt>
                      <dd>{value}&quot;</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-1 border-t border-black/10 pt-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>
              {order.shipping === 0 ? "Free" : formatPrice(order.shipping)}
            </span>
          </div>
          <div className="flex justify-between text-base font-medium">
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
