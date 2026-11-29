"use client";

import { useState } from "react";
import { SectionHeading } from "@/components/SectionHeading";
import { formatDate, formatPrice } from "@/lib/format";
import Link from "next/link";

type TrackedOrder = {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  createdAt: string;
  customerName: string;
  total: number;
  items: Array<{
    id: number;
    productName: string;
    quantity: number;
    size: string | null;
    isMadeToMeasure: boolean;
  }>;
};

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch("/api/track-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, contact }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to locate order.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-10">
      <SectionHeading eyebrow="Help" title="Track Your Order" />
      <p className="mt-3 text-sm text-[var(--color-charcoal)]/70">
        Enter your NAADE order number and the email or phone number used during checkout to check live shipment tracking.
      </p>

      <form onSubmit={handleTrack} className="mt-8 border border-[var(--color-line)] bg-white p-6 space-y-4">
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/70">
            Order Number
          </span>
          <input
            type="text"
            required
            placeholder="e.g. NAADE-L8K2-1049"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="mt-1.5 w-full border border-[var(--color-charcoal)]/25 px-3 py-2.5 text-sm outline-none focus:border-[var(--color-charcoal)]"
          />
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/70">
            Email or Phone Number
          </span>
          <input
            type="text"
            required
            placeholder="e.g. yourname@example.com or 9876543210"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            className="mt-1.5 w-full border border-[var(--color-charcoal)]/25 px-3 py-2.5 text-sm outline-none focus:border-[var(--color-charcoal)]"
          />
        </label>

        {error ? <p className="text-sm text-[var(--color-maroon)]">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#2a1a12] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] !text-[#ffffff] hover:bg-black disabled:opacity-50 transition-colors"
        >
          {loading ? "Searching…" : "Track Order"}
        </button>
      </form>

      {order ? (
        <div className="mt-10 border border-[var(--color-line)] bg-[var(--color-offwhite)] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[var(--color-line)] pb-4">
            <div>
              <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Order Status</span>
              <p className="font-serif-display text-xl text-[var(--color-charcoal)]">{order.orderStatus}</p>
            </div>
            <div className="mt-2 sm:mt-0 text-sm">
              <span className="text-xs text-[var(--color-charcoal)]/60">Payment: </span>
              <span className="font-semibold text-green-800">{order.paymentStatus}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Order Placed</span>
              <p className="mt-1 font-medium">{formatDate(order.createdAt)}</p>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Total Amount</span>
              <p className="mt-1 font-medium">{formatPrice(order.total)}</p>
            </div>
          </div>

          {order.trackingNumber || order.trackingUrl ? (
            <div className="border-t border-[var(--color-line)] pt-4">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-maroon)]">
                Shipment Courier Details
              </span>
              <p className="mt-1 text-sm font-medium">
                {[order.trackingCarrier, order.trackingNumber].filter(Boolean).join(" · ")}
              </p>
              {order.trackingUrl ? (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-semibold uppercase tracking-[0.08em] underline underline-offset-4"
                >
                  Open Live Courier Tracking &rarr;
                </a>
              ) : null}
            </div>
          ) : (
            <p className="border-t border-[var(--color-line)] pt-4 text-xs text-[var(--color-charcoal)]/60">
              Shipment is currently being handwoven / prepared. Tracking details will appear here once dispatched.
            </p>
          )}

          <div className="border-t border-[var(--color-line)] pt-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">
              Items Ordered
            </span>
            <ul className="mt-2 divide-y divide-[var(--color-line)]/60 text-xs">
              {order.items.map((item) => (
                <li key={item.id} className="py-2 flex justify-between">
                  <span>
                    {item.productName} &times; {item.quantity}
                  </span>
                  <span className="text-[var(--color-charcoal)]/60">
                    {item.isMadeToMeasure ? "Made to Measure" : item.size ? `Size ${item.size}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </main>
  );
}
