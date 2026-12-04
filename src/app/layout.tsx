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
    default: "NAADE | Wear the Legacy — Pochampally Ikat Handloom Fashion",
    template: "%s | NAADE",
  },
  description:
    "NAADE is premium Pochampally Ikat handloom fashion — featuring handwoven Silk Sarees, Cotton Sarees, Cotton Blend Sarees, and Women Dresses from Telangana, India.",
  keywords: [
    "NAADE",
    "NAADE handloom",
    "NAADE shop",
    "NAADE Ikat",
    "Ikat handloom fashion",
    "Pochampally Ikat silk sarees",
    "Pochampally cotton sarees",
    "Ikat women dresses",
    "naade.shop",
  ],
  alternates: {
    canonical: "https://naade.shop",
  },
  icons: {
    icon: [
      { url: "/images/naade-logo.jpg", type: "image/jpeg", sizes: "150x150" },
    ],
    shortcut: ["/images/naade-logo.jpg"],
    apple: [
      { url: "/images/naade-logo.jpg", type: "image/jpeg", sizes: "150x150" },
    ],
  },
  openGraph: {
    type: "website",
    siteName: "NAADE",
    title: "NAADE — Wear the Legacy",
    description:
      "Pochampally Ikat handloom fashion — Silk Sarees, Cotton Sarees, Cotton Blend Sarees & Women Dresses.",
    url: "https://naade.shop",
    images: [
      {
        url: "/images/naade-logo.jpg",
        width: 512,
        height: 512,
        alt: "NAADE Pochampally Ikat Handloom Fashion",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NAADE — Wear the Legacy",
    description:
      "Pochampally Ikat handloom fashion — Silk Sarees, Cotton Sarees, Cotton Blend Sarees & Women Dresses.",
    images: ["/images/naade-logo.jpg"],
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
        logo: `${siteUrl}/images/naade-logo.jpg`,
        description:
          "NAADE is Pochampally Ikat handloom fashion — Silk Sarees, Cotton Sarees, Cotton Blend Sarees, and Women Dresses handwoven in Telangana, India.",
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
