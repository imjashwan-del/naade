import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { WishlistProvider } from "@/lib/wishlist-context";
import { ToastProvider } from "@/lib/toast-context";
import { SiteChrome } from "@/components/SiteChrome";
import { getSiteContent } from "@/lib/site-content-db";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#eadfca",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const cormorant = { variable: "font-serif" };
const inter = { variable: "font-sans" };

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://naade.shop",
  ),
  title: {
    default: "NAADE | Wear the Legacy — Contemporary Pochampally Ikat",
    template: "%s | NAADE",
  },
  description:
    "NAADE is premium contemporary menswear crafted from authentic Pochampally Ikat, handwoven in Telangana, India.",
  keywords: [
    "NAADE",
    "NAADE handloom",
    "NAADE shop",
    "NAADE Ikat",
    "NAADE menswear",
    "Pochampally Ikat",
    "Handloom menswear India",
    "naade.shop",
  ],
  alternates: {
    canonical: "https://naade.shop",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon",
  },
  openGraph: {
    type: "website",
    siteName: "NAADE",
    title: "NAADE — Wear the Legacy",
    description:
      "Contemporary menswear crafted from handwoven Pochampally Ikat.",
    url: "https://naade.shop",
    images: [
      {
        url: "/images/hero.jpg",
        width: 1200,
        height: 630,
        alt: "NAADE Contemporary Ikat Menswear",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NAADE — Wear the Legacy",
    description:
      "Contemporary menswear crafted from handwoven Pochampally Ikat.",
    images: ["/images/hero.jpg"],
  },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const globalContent = await getSiteContent("global");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://naade.shop";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "OnlineStore"],
        "@id": `${siteUrl}/#organization`,
        name: "NAADE",
        alternateName: ["NAADE Handlooms", "NAADE Shop", "NAADE Ikat"],
        url: siteUrl,
        logo: `${siteUrl}/images/heritage/ikat-motif.png`,
        description:
          "NAADE is premium contemporary menswear crafted from authentic Pochampally Ikat, handwoven in Telangana, India.",
        sameAs: ["https://www.instagram.com/naade_handloom"],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "NAADE",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/shop?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-[var(--bg)] font-sans text-[var(--ink)] antialiased">
        <ToastProvider>
          <WishlistProvider>
            <CartProvider>
              <SiteChrome globalContent={globalContent}>{children}</SiteChrome>
            </CartProvider>
          </WishlistProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
