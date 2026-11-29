import { SectionHeading } from "@/components/SectionHeading";
import { getSiteContent } from "@/lib/site-content-db";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping Policy — NAADE",
  description: "Shipping and dispatch information for NAADE orders across India.",
};

export default async function ShippingPage() {
  const content = await getSiteContent("shipping");
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-10">
      <SectionHeading eyebrow={content.eyebrow} title={content.title} />
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--color-charcoal)]/80">
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Standard Deliveries</h2>
          <p className="mt-1.5">{content.standard}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Made to Measure Timeline</h2>
          <p className="mt-1.5">{content.madeToMeasure}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Complimentary Shipping</h2>
          <p className="mt-1.5">{content.complimentary}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Courier Partners & Tracking</h2>
          <p className="mt-1.5">
            We partner with reliable courier services including Blue Dart, Delhivery, and DTDC. Once dispatched, a live tracking link is sent via email and updated in your order tracking dashboard.
          </p>
        </div>
      </div>
    </main>
  );
}
