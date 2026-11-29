import { SectionHeading } from "@/components/SectionHeading";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions — NAADE",
  description: "Terms and Conditions governing the use of the NAADE online store and purchase of handwoven Ikat garments.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-10">
      <SectionHeading eyebrow="Legal" title="Terms & Conditions" />
      <div className="mt-10 space-y-8 text-sm leading-relaxed text-[var(--color-charcoal)]/80">
        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">1. Overview & General Terms</h2>
          <p className="mt-2">
            Welcome to NAADE (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;). By accessing our website or purchasing any products from us,
            you engage in our &quot;Service&quot; and agree to be bound by the following Terms and Conditions. Please review these terms
            carefully prior to completing an order.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">2. Handcrafted & Handwoven Products</h2>
          <p className="mt-2">
            Each NAADE garment is crafted using authentic hand-dyed and handwoven Pochampally Ikat cloth. Due to the artisanal,
            resist-dye nature of the weaving technique, minor variations in weave alignment, dye saturation, and texture are inherent
            characteristics of authentic handwoven textiles and are not considered manufacturing defects.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">3. Made to Measure Orders</h2>
          <p className="mt-2">
            Garments ordered with custom measurements are individual commissions cut and tailored specifically to your supplied
            dimensions. Customers are responsible for providing accurate measurements. Because made-to-measure garments cannot be resold,
            they are final sale and non-refundable unless there is a verifiable fabrication defect.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">4. Pricing & Online Payments</h2>
          <p className="mt-2">
            All prices are quoted in Indian Rupees (INR) and include applicable Goods and Services Tax (GST). NAADE operates as a prepaid
            storefront. Online payments are processed securely through certified payment gateways (including Razorpay). We do not store or
            have access to your card credentials, bank passwords, or UPI MPINs.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">5. Order Cancellation</h2>
          <p className="mt-2">
            Standard size orders may be cancelled within 24 hours of placement by contacting customer support. Made-to-measure orders
            may only be cancelled prior to yarn cutting and tailoring commencing (within 24 hours of placement). Once an order is in
            production or has been dispatched, cancellation is no longer possible.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">6. Governing Law & Jurisdiction</h2>
          <p className="mt-2">
            These terms shall be governed by and construed in accordance with the laws of India. Any disputes arising out of or in
            connection with transactions on this website shall be subject to the exclusive jurisdiction of the competent courts in
            Telangana, India.
          </p>
        </section>
      </div>
    </main>
  );
}
