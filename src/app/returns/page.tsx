import { SectionHeading } from "@/components/SectionHeading";
import { getSiteContent } from "@/lib/site-content-db";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Returns & Refunds Policy — NAADE",
  description: "Returns, refunds, and cancellations policy for NAADE handcrafted Ikat garments.",
};

export default async function ReturnsPage() {
  const content = await getSiteContent("returns");
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-10">
      <SectionHeading eyebrow={content.eyebrow} title={content.title} />
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--color-charcoal)]/80">
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Standard Sizes</h2>
          <p className="mt-1.5">{content.standard}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Made to Measure</h2>
          <p className="mt-1.5">{content.madeToMeasure}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">How to Initiate a Return</h2>
          <p className="mt-1.5">{content.instructions}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Refund Processing Timeline</h2>
          <p className="mt-1.5">{content.refundTimeline}</p>
        </div>
        <div>
          <h2 className="font-semibold uppercase tracking-[0.08em] text-[var(--color-charcoal)]">Cancellation Policy</h2>
          <p className="mt-1.5">{content.cancellation}</p>
        </div>
      </div>
    </main>
  );
}
