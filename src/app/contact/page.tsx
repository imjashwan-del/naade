import { SectionHeading } from "@/components/SectionHeading";
import { getSiteContent } from "@/lib/site-content-db";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us — NAADE",
  description: "Get in touch with the NAADE studio for customer support, custom tailoring enquiries, or order assistance.",
};

export default async function ContactPage() {
  const content = await getSiteContent("contact");
  const cleanDigits = content.phone.replace(/\D/g, "");
  const whatsappDigits =
    cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits || "918555909550";
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-10">
      <SectionHeading eyebrow={content.eyebrow} title={content.title} />
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--color-charcoal)]/80">
        <p>{content.intro}</p>
        <div className="border border-[var(--color-line)] bg-[var(--color-offwhite)] p-6 space-y-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Email Support</span>
            <p className="font-medium text-[var(--color-charcoal)]">
              <a href={`mailto:${content.email}`} className="hover:underline">{content.email}</a>
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Customer Phone &amp; WhatsApp</span>
            <p className="font-medium text-[var(--color-charcoal)] flex flex-wrap items-center gap-3">
              <a href={`tel:${content.phone.replace(/[^+\d]/g, "")}`} className="hover:underline">{content.phone}</a>
              <a
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[var(--color-oxblood)] hover:underline"
              >
                WhatsApp &rarr;
              </a>
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Instagram Studio</span>
            <p className="font-medium text-[var(--color-charcoal)]">
              <a
                href="https://www.instagram.com/naade_handloom/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline text-[var(--color-oxblood)]"
              >
                @naade_handloom ↗
              </a>
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-charcoal)]/50">Weaving Studio & Workshop</span>
            <p className="font-medium text-[var(--color-charcoal)]">{content.studio}</p>
          </div>
        </div>
        <p className="text-xs text-[var(--color-charcoal)]/60">{content.response}</p>
      </div>
    </main>
  );
}
