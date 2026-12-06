import { SectionHeading } from "@/components/SectionHeading";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — NAADE",
  description: "Privacy policy detailing how NAADE collects, safeguards, and handles customer data.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-10">
      <SectionHeading eyebrow="Privacy" title="Privacy Policy" />
      <div className="mt-10 space-y-8 text-sm leading-relaxed text-[var(--color-charcoal)]/80">
        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">1. Information We Collect</h2>
          <p className="mt-2">
            When you visit NAADE or place an order, we collect information necessary to fulfill your purchase and provide a seamless
            experience. This includes your name, shipping address, billing address, email address, phone number, and tailor measurements
            (when you choose our Made to Measure service).
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">2. How We Use Your Information</h2>
          <p className="mt-2">
            We use your personal information solely to process orders, arrange courier delivery, communicate order status updates via
            email or SMS, and provide customer support. We do not sell, rent, or trade your personal information to third-party marketers.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">3. Payment Security</h2>
          <p className="mt-2">
            All financial transactions are conducted through PCI-DSS compliant third-party payment aggregators (such as Razorpay). NAADE
            never receives, stores, or processes your credit card numbers, debit card PINs, or UPI authentication credentials.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">4. Data Retention & Cookies</h2>
          <p className="mt-2">
            We retain your order records for fulfillment, accounting, and tax compliance purposes. We use functional cookies and local
            browser storage exclusively to maintain your shopping bag across browsing sessions and provide a fast, secure website experience.
          </p>
        </section>

        <section>
          <h2 className="font-serif-display text-lg text-[var(--color-charcoal)]">5. Grievance Redressal & Contact</h2>
          <p className="mt-2">
            For questions regarding this policy, or to request access, correction, or deletion of your personal data, please contact our
            Grievance Officer at <a href="mailto:naadehandlooms@gmail.com" className="underline underline-offset-4">naadehandlooms@gmail.com</a>.
          </p>
        </section>
      </div>
    </main>
  );
}
