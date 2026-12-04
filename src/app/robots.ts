import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://naade.shop";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/images/"],
      disallow: [
        "/admin",
        "/admin/",
        "/api",
        "/api/",
        "/cart",
        "/checkout",
        "/order-confirmation",
        "/order-status",
        "/track-order",
        "/uploads",
        "/uploads/",
        "/_next/data/",
      ],
    },
    sitemap: `${siteUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}